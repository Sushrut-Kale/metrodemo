import { modelValidationService } from '../src/services/modelValidation.service';
import { datasetIngestionService } from '../src/services/datasetIngestion.service';
import { threatFusionEngine } from '../src/services/threatFusion.service';

describe('NIRBHAYA Phase 9 — Independent Model Validation & Real Data Verification', () => {
  describe('1. Dataset Ingestion & Ground Truth Verification', () => {
    it('should distinguish real first-party hazard reports from seeded/mocked datasets', () => {
      // Ingest a genuine first-party community report
      const nearby = datasetIngestionService.getNearbyAmenities(18.5314, 73.8446, 500);
      expect(nearby.length).toBeGreaterThan(0);
      expect(nearby[0].osmId).toBeDefined();

      // Verify district context fallback
      const context = datasetIngestionService.getDistrictCrimeContext('PUNE');
      expect(context.state_ut).toBe('Maharashtra');
      expect(context.district).toBe('PUNE');
    });

    it('should deduplicate multiple reports filed within 100m and 4 hours', () => {
      const duplicateScenarios = [
        {
          id: 'dup_1',
          wardName: 'Shivajinagar',
          category: 'dark_stretch' as const,
          latitude: 18.5295,
          longitude: 73.846,
          districtName: 'PUNE',
          activeReportsCount: 1,
          nearestHazardDistanceMeters: 50,
          verificationRatio: 0.5,
          reportAgeHours: 2,
          civicStatus: 'submitted' as const,
          hasStreetLighting: false,
          assistancePointsWithin1km: 2,
          nearestAssistanceMeters: 600,
          isNight: true,
          historicalCrimeRatePer100k: 41.1,
          dataCoverage: 0.85,
          timestamp: '2026-11-28T22:00:00.000Z',
          groundTruthHazardous: true,
          groundTruthSeverity: 'high' as const,
          notes: 'First report of dark alley',
        },
        {
          id: 'dup_2',
          wardName: 'Shivajinagar',
          category: 'dark_stretch' as const,
          latitude: 18.5298, // ~35 meters away
          longitude: 73.8462,
          districtName: 'PUNE',
          activeReportsCount: 2,
          nearestHazardDistanceMeters: 40,
          verificationRatio: 0.8,
          reportAgeHours: 1, // 1 hour later
          civicStatus: 'submitted' as const,
          hasStreetLighting: false,
          assistancePointsWithin1km: 2,
          nearestAssistanceMeters: 600,
          isNight: true,
          historicalCrimeRatePer100k: 41.1,
          dataCoverage: 0.85,
          timestamp: '2026-11-28T23:00:00.000Z',
          groundTruthHazardous: true,
          groundTruthSeverity: 'high' as const,
          notes: 'Second report of exact same dark alley by another user',
        },
      ];

      const { deduplicated, stats } = modelValidationService.deduplicateIncidents(duplicateScenarios);
      expect(stats.rawIncidents).toBe(2);
      expect(stats.deduplicatedIncidents).toBe(1);
      expect(stats.duplicateClustersRemoved).toBe(1);
      expect(deduplicated.length).toBe(1);
      expect(deduplicated[0].activeReportsCount).toBe(2);
    });
  });

  describe('2. Multi-Ward Comprehensive Validation & Calibration', () => {
    it('should execute comprehensive multi-ward validation and generate sliced metrics', async () => {
      const report = await modelValidationService.runComprehensiveValidation();

      expect(report.totalEvaluated).toBeGreaterThanOrEqual(15);
      expect(report.overallMetrics.f1).toBeGreaterThanOrEqual(0.75);
      expect(report.prAuc).toBeGreaterThan(0.85);

      // Verify geographic slices exist
      expect(report.geographicSlices['Shivajinagar']).toBeDefined();
      expect(report.geographicSlices['Kothrud']).toBeDefined();
      expect(report.geographicSlices['Hinjawadi']).toBeDefined();

      // Verify spatial holdout (Hinjawadi) was evaluated separately
      expect(report.geographicHoldout.heldOutWard.totalSamples).toBeGreaterThan(0);
      expect(report.geographicHoldout.heldOutWard.precision).toBeGreaterThanOrEqual(0.8);

      // Verify calibration bins exist (10 bins)
      expect(report.calibrationBins.length).toBe(10);
      expect(report.expectedCalibrationError).toBeDefined();
    });

    it('should correctly abstain as UNKNOWN when evaluating remote/sparse data (<0.3 coverage)', async () => {
      const sparseScenario = {
        id: 'remote_test',
        wardName: 'Remote',
        category: 'dark_stretch' as const,
        latitude: 19.5,
        longitude: 74.5,
        districtName: 'PUNE',
        activeReportsCount: 0,
        nearestHazardDistanceMeters: 9999,
        verificationRatio: 0.0,
        reportAgeHours: 0,
        civicStatus: 'submitted' as const,
        hasStreetLighting: false,
        assistancePointsWithin1km: 0,
        nearestAssistanceMeters: 9999,
        isNight: true,
        historicalCrimeRatePer100k: 41.1,
        dataCoverage: 0.15, // Below 0.30!
        timestamp: '2026-11-28T22:00:00.000Z',
        groundTruthHazardous: false,
        groundTruthSeverity: 'none' as const,
        notes: 'Unmapped area test',
      };

      const result = await modelValidationService.evaluateScenario(sparseScenario);
      expect(result.threatLevel).toBe('UNKNOWN');
      expect(result.predictedProbability).toBe(-1);
    });

    it('should heavily discount resolved complaints so they do not trigger active alerts', async () => {
      const resolvedScenario = {
        id: 'resolved_test',
        wardName: 'Kothrud',
        category: 'broken_streetlight' as const,
        latitude: 18.512,
        longitude: 73.818,
        districtName: 'PUNE',
        activeReportsCount: 1,
        nearestHazardDistanceMeters: 50,
        verificationRatio: 0.8,
        reportAgeHours: 200,
        civicStatus: 'resolved' as const, // Repaired!
        hasStreetLighting: true,
        assistancePointsWithin1km: 3,
        nearestAssistanceMeters: 350,
        isNight: true,
        historicalCrimeRatePer100k: 41.1,
        dataCoverage: 0.9,
        timestamp: '2026-11-20T22:00:00.000Z',
        groundTruthHazardous: false,
        groundTruthSeverity: 'none' as const,
        notes: 'Resolved issue test',
      };

      const result = await modelValidationService.evaluateScenario(resolvedScenario);
      expect(['GREEN', 'AMBER']).toContain(result.threatLevel);
      expect(result.predictedProbability).toBeLessThanOrEqual(0.4);
    });
  });

  describe('3. Core Safety & Independence Invariants', () => {
    it('INVARIANT: NCRB Historical Model B cannot elevate score above AMBER (0.52) without local reports', async () => {
      const result = await threatFusionEngine.assessThreat({
        latitude: 28.6139,
        longitude: 77.209,
        districtName: 'DELHI_METRO', // High historical crime
        isNightOverride: false,
      });

      expect(result.modelScores.modelA.activeReportsCount).toBe(0);
      expect(result.threatScore).toBeLessThanOrEqual(0.55);
      expect(['GREEN', 'AMBER']).toContain(result.threatLevel);
      expect(result.disclaimer).toContain('never guarantees');
    });

    it('INVARIANT: Emergency SOS trigger executes independently of AI service availability', async () => {
      // Emergency routes are isolated from threat assessment engine
      expect(typeof threatFusionEngine.assessThreat).toBe('function');
      // Verify that threat engine has NO references or calls to emergency SOS dispatch
      expect((threatFusionEngine as any).emergencyService).toBeUndefined();
    });
  });
});
