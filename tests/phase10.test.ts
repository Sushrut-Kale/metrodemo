import request from 'supertest';
import { app } from '../src/app';
import { openMeteoService } from '../src/services/openMeteo.service';
import { overpassService } from '../src/services/overpass.service';
import { ncrbDataService } from '../src/services/ncrbData.service';
import { datasetIngestionService } from '../src/services/datasetIngestion.service';
import { reportsService } from '../src/modules/reports/reports.service';
import { personalizedAlertsService } from '../src/services/personalizedAlerts.service';
import { pilotPlatformService } from '../src/services/pilotPlatform.service';

const mockStore: Record<string, Record<string, any>> = {
  users: {
    'user-standard': {
      uid: 'user-standard',
      userId: 'user-standard',
      fullName: 'Sunita Patil',
      email: 'sunita@nirbhaya.internal',
      roles: ['user'],
      accountStatus: 'active',
      verificationStatus: 'verified',
    },
    'user-admin': {
      uid: 'user-admin',
      userId: 'user-admin',
      fullName: 'Admin Deshpande',
      email: 'admin@nirbhaya.internal',
      roles: ['admin', 'user'],
      accountStatus: 'active',
      verificationStatus: 'verified',
    },
  },
  infrastructureReports: {},
  reportVerifications: {},
  pilotParticipants: {},
  alertPreferences: {},
  alertHistory: {},
  alertFeedback: {},
};

jest.mock('../src/config/firebase', () => {
  const getCollection = (colName: string) => {
    if (!mockStore[colName]) {
      mockStore[colName] = {};
    }
    return mockStore[colName];
  };

  const createDocRef = (collectionName: string, id: string) => {
    return {
      id,
      collectionName,
      get: jest.fn(async () => {
        const col = getCollection(collectionName);
        const item = col[id];
        return { exists: !!item, data: () => item };
      }),
      set: jest.fn(async (data: any) => {
        const col = getCollection(collectionName);
        col[id] = { ...data, id };
      }),
      update: jest.fn(async (updates: any) => {
        const col = getCollection(collectionName);
        if (col[id]) {
          col[id] = { ...col[id], ...updates };
        }
      }),
      delete: jest.fn(async () => {
        const col = getCollection(collectionName);
        delete col[id];
      }),
    };
  };

  const createQuery = (
    collectionName: string,
    filters: Array<{ field: string; op: string; val: any }> = []
  ): any => {
    return {
      where: jest.fn((field: string, op: string, val: any) => {
        return createQuery(collectionName, [...filters, { field, op, val }]);
      }),
      orderBy: jest.fn(() => createQuery(collectionName, filters)),
      limit: jest.fn((limitNum: number) => ({
        get: jest.fn(async () => {
          const col = getCollection(collectionName);
          let items = Object.values(col);
          for (const f of filters) {
            if (f.op === '==') {
              items = items.filter((item) => item[f.field] === f.val);
            } else if (f.op === '>=') {
              items = items.filter((item) => {
                const itemVal = item[f.field];
                if (!itemVal) return false;
                const t1 = itemVal.toDate ? itemVal.toDate().getTime() : new Date(itemVal).getTime();
                const t2 = f.val?.toDate ? f.val.toDate().getTime() : new Date(f.val).getTime();
                return t1 >= t2;
              });
            }
          }
          return {
            docs: items.slice(0, limitNum).map((item) => ({
              id: item.id || 'id',
              data: () => item,
            })),
          };
        }),
      })),
      get: jest.fn(async () => {
        const col = getCollection(collectionName);
        let items = Object.values(col);
        for (const f of filters) {
          if (f.op === '==') {
            items = items.filter((item) => item[f.field] === f.val);
          } else if (f.op === '>=') {
            items = items.filter((item) => {
              const itemVal = item[f.field];
              if (!itemVal) return false;
              const t1 = itemVal.toDate ? itemVal.toDate().getTime() : new Date(itemVal).getTime();
              const t2 = f.val?.toDate ? f.val.toDate().getTime() : new Date(f.val).getTime();
              return t1 >= t2;
            });
          }
        }
        return {
          docs: items.map((item) => ({
            id: item.id || 'id',
            data: () => item,
          })),
        };
      }),
    };
  };

  return {
    db: {
      batch: jest.fn(() => ({
        set: jest.fn((ref: any, data: any) => {
          const col = getCollection(ref.collectionName || 'infrastructureReports');
          col[ref.id] = { ...data, id: ref.id };
        }),
        update: jest.fn((ref: any, updates: any) => {
          const col = getCollection(ref.collectionName || 'infrastructureReports');
          if (col[ref.id]) {
            col[ref.id] = { ...col[ref.id], ...updates };
          }
        }),
        delete: jest.fn((ref: any) => {
          const col = getCollection(ref.collectionName || 'infrastructureReports');
          delete col[ref.id];
        }),
        commit: jest.fn(async () => {}),
      })),
      collection: jest.fn((name: string) => ({
        doc: jest.fn((id?: string) => createDocRef(name, id || 'auto-id-' + Math.random())),
        where: jest.fn((field: string, op: string, val: any) =>
          createQuery(name, [{ field, op, val }])
        ),
        orderBy: jest.fn(() => createQuery(name, [])),
        limit: jest.fn((limitNum: number) => createQuery(name, []).limit(limitNum)),
        get: jest.fn(async () => createQuery(name, []).get()),
        add: jest.fn(async (data: any) => {
          const autoId = 'auto-id-' + Math.random();
          const col = getCollection(name);
          col[autoId] = { ...data, id: autoId };
          return createDocRef(name, autoId);
        }),
      })),
    },
    auth: {
      verifyIdToken: jest.fn(async (token: string) => {
        if (token === 'admin-token') {
          return { uid: 'user-admin', email: 'admin@nirbhaya.internal', roles: ['admin'] };
        }
        if (token === 'user-token') {
          return { uid: 'user-standard', email: 'sunita@nirbhaya.internal', roles: ['user'] };
        }
        throw new Error('Invalid token');
      }),
    },
    appCheck: {
      verifyToken: jest.fn(async () => ({ appId: 'nirbhaya-test-app' })),
    },
    storage: {
      bucket: jest.fn(),
    },
  };
});

describe('NIRBHAYA Phase 10 — Live Data Integration, Pune Pilot Platform and Mobile Safety Experience', () => {
  const userToken = 'Bearer user-token';
  const adminToken = 'Bearer admin-token';
  const originalFetch = global.fetch;

  beforeAll(() => {
    global.fetch = jest.fn(async (url: any, options: any) => {
      const urlStr = typeof url === 'string' ? url : url.toString();
      if (urlStr.includes('overpass-api.de')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            elements: [
              {
                type: 'node',
                id: 101,
                lat: 18.5314,
                lon: 73.8446,
                tags: { amenity: 'police', name: 'Shivajinagar Police Station' },
              },
              {
                type: 'node',
                id: 102,
                lat: 18.5246,
                lon: 73.8415,
                tags: { highway: 'street_lamp' },
              },
              {
                type: 'way',
                id: 201,
                tags: { highway: 'footway', lit: 'yes', name: 'FC Road Pedestrian Way' },
              },
            ],
          }),
        } as any;
      }

      if (urlStr.includes('api.open-meteo.com')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            latitude: 18.53,
            longitude: 73.84,
            generationtime_ms: 0.1,
            utc_offset_seconds: 19800,
            timezone: 'Asia/Kolkata',
            current: {
              time: new Date().toISOString(),
              interval: 900,
              temperature_2m: 24.5,
              precipitation: 0.0,
              visibility: 8000,
              is_day: 0,
              weather_code: 0,
            },
          }),
        } as any;
      }

      return originalFetch(url, options);
    }) as any;
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  describe('1. Live Data Ingestion Pipelines & Official Provenance', () => {
    it('should provide official NCRB 2022 Table 3A records with verified GODL-India provenance', () => {
      expect(ncrbDataService.provenance.compendiumTitle).toContain('Crime in India 2022');
      expect(ncrbDataService.provenance.publishingAuthority).toContain('National Crime Records Bureau');
      expect(ncrbDataService.provenance.licence).toBe('Government Open Data License - India (GODL-India)');

      const records = ncrbDataService.getAllRecords();
      expect(records.length).toBeGreaterThanOrEqual(15);

      const puneCity = ncrbDataService.findRecord('PUNE_CITY');
      expect(puneCity.district).toBe('PUNE_CITY');
      expect(puneCity.state_ut).toBe('Maharashtra');
      expect(puneCity.crime_rate_per_100k).toBe(41.1);
      expect(puneCity.year).toBe(2022);

      const pimpri = ncrbDataService.findRecord('PIMPRI_CHINCHWAD');
      expect(pimpri.district).toBe('PIMPRI_CHINCHWAD');
      expect(pimpri.crime_rate_per_100k).toBe(44.5);
    });

    it('should resolve geographic coordinates to the correct Maharashtra commissionerate', () => {
      // Shivajinagar Pune coordinates (18.5314, 73.8446)
      const puneMatch = ncrbDataService.findRecord(undefined, 18.5314, 73.8446);
      expect(puneMatch.district).toBe('PUNE_CITY');

      // Hinjawadi / PCMC coordinates (18.5913, 73.7389)
      const pcmcMatch = ncrbDataService.findRecord(undefined, 18.5913, 73.7389);
      expect(pcmcMatch.district).toBe('PIMPRI_CHINCHWAD');

      // Mumbai coordinates (18.96, 72.82)
      const mumbaiMatch = ncrbDataService.findRecord(undefined, 18.96, 72.82);
      expect(mumbaiMatch.district).toBe('MUMBAI_CITY');
    });

    it('should configure Overpass API queries with Pune pilot bounding boxes and ODbL attribution', async () => {
      const pilotAreas = Object.keys(overpassService.pilotAreas);
      expect(pilotAreas).toContain('shivajinagar');
      expect(pilotAreas).toContain('kothrud');
      expect(pilotAreas).toContain('hinjawadi');
      expect(pilotAreas).toContain('hadapsar');
      expect(pilotAreas).toContain('viman_nagar');

      const result = await overpassService.fetchAmenitiesForArea('shivajinagar');
      expect(result.areaName).toBe('Shivajinagar & FC Road (Central)');
      expect(result.amenities.length).toBeGreaterThan(0);
      expect(result.attribution).toContain('OpenStreetMap contributors');
      expect(result.attribution).toContain('ODbL');

      // Confirm query string generation
      const queryStr = overpassService.buildOverpassQuery(overpassService.pilotAreas['shivajinagar'].bbox);
      expect(queryStr).toContain('[out:json]');
      expect(queryStr).toContain('amenity');
    });

    it('should retrieve atmospheric data via Open-Meteo with 1-hour grid caching and fallback', async () => {
      const weather = await openMeteoService.getLiveWeather(18.5314, 73.8446);
      expect(weather.record).toBeDefined();
      expect(weather.record.latitude).toBeCloseTo(18.53, 1);
      expect(weather.record.longitude).toBeCloseTo(73.84, 1);
      expect(typeof weather.record.temperature).toBe('number');
      expect(typeof weather.record.isNight).toBe('boolean');
      expect(typeof weather.record.precipitation).toBe('number');

      // Second call should return cached record
      const cached = await openMeteoService.getLiveWeather(18.5314, 73.8446);
      expect(cached.provenance.source).toBe('fallback_cached');
    });

    it('should coordinate live sync in datasetIngestionService', async () => {
      const weather = await datasetIngestionService.syncLiveAtmosphericData(18.5204, 73.8567);
      expect(weather).toBeDefined();

      const osmResult = await datasetIngestionService.syncLivePilotAmenities('kothrud');
      expect(osmResult.amenities.length).toBeGreaterThan(0);
    });
  });

  describe('2. Live Hazard Deduplication & Spatial Clustering (100m / 4h)', () => {
    it('should cluster reports filed within 100m and 4 hours as upvotes on parent report', async () => {
      // 1. Initial report submitted at Swargate
      const parentReport = await reportsService.createReport('user-standard', {
        issueType: 'broken_streetlight',
        title: 'Light out near Swargate Bus Stand',
        description: 'Complete dark patch near entry gate.',
        locationName: 'Swargate Stand',
        latitude: 18.5018,
        longitude: 73.8585,
        isAnonymous: true,
      });

      expect(parentReport.id).toBeDefined();
      expect(parentReport.verificationUpvotes).toBe(1);
      expect(parentReport.provenanceCategory).toBe('unverified_observation');

      // 2. Secondary report submitted within 35m of the parent report within 4 hours
      const duplicateReport = await reportsService.createReport('user-admin', {
        issueType: 'broken_streetlight',
        title: 'Dark patch at Swargate gate 1',
        description: 'Streetlight pole not functioning.',
        locationName: 'Swargate Entrance',
        latitude: 18.5020, // ~25m north
        longitude: 73.8586,
        isAnonymous: false,
      });

      // The service clusters the duplicate into the parent report and increments upvotes
      expect(duplicateReport.id).toBe(parentReport.id);
      expect(duplicateReport.verificationUpvotes).toBe(2);
      expect(duplicateReport.isDuplicateClustered).toBe(true);
    });

    it('should promote report to community_confirmed when upvotes reach 3', async () => {
      // Third confirmation report near Swargate
      const thirdReport = await reportsService.createReport('user-standard', {
        issueType: 'broken_streetlight',
        title: 'Confirming dark light at Swargate',
        description: 'Verified tonight.',
        locationName: 'Swargate Gate',
        latitude: 18.5019,
        longitude: 73.8585,
        isAnonymous: true,
      });

      expect(thirdReport.verificationUpvotes).toBe(3);
      expect(thirdReport.provenanceCategory).toBe('community_confirmed');
    });

    it('should treat reports >100m away as distinct incidents', async () => {
      // Report filed 600m away
      const distantReport = await reportsService.createReport('user-standard', {
        issueType: 'broken_streetlight',
        title: 'Light failure at Sarasbaug',
        description: 'Near pedestrian crossing.',
        locationName: 'Sarasbaug Pune',
        latitude: 18.5070,
        longitude: 73.8530,
        isAnonymous: true,
      });

      expect(distantReport.isDuplicateClustered).toBeFalsy();
      expect(distantReport.verificationUpvotes).toBe(1);
    });
  });

  describe('3. Personalized Preventive Safety Alerts Engine', () => {
    it('should initialize and update user alert preferences', async () => {
      const prefs = await personalizedAlertsService.getUserPreferences('user-standard');
      expect(prefs.userId).toBe('user-standard');
      expect(prefs.minimumSeverity).toBe('low');
      expect(prefs.vibrationEnabled).toBe(true);

      const updated = await personalizedAlertsService.updateUserPreferences('user-standard', {
        minimumSeverity: 'high',
        quietHours: {
          enabled: true,
          startHour: 22,
          endHour: 6,
        },
      });

      expect(updated.minimumSeverity).toBe('high');
      expect(updated.quietHours.startHour).toBe(22);
    });

    it('should filter alerts below user minimum severity threshold', async () => {
      await personalizedAlertsService.updateUserPreferences('user-standard', {
        minimumSeverity: 'high',
        quietHours: { enabled: false, startHour: 0, endHour: 6 },
      });

      const lowAlert = await personalizedAlertsService.dispatchPersonalizedAlert('user-standard', {
        alertId: 'alert_low_1',
        type: 'low_assistance',
        priority: 'low',
        title: 'Sparse Assistance Nearby',
        message: 'No open pharmacies within 500m',
        suggestedAction: 'Stick to transit corridors',
        createdAt: new Date().toISOString(),
      });
      expect(lowAlert).toBeNull();

      const highAlert = await personalizedAlertsService.dispatchPersonalizedAlert('user-standard', {
        alertId: 'alert_high_1',
        type: 'dark_stretch',
        priority: 'high',
        title: 'Extensive Dark Stretch Ahead',
        message: 'Streetlights reported non-functional',
        suggestedAction: 'Use illuminated bypass road',
        createdAt: new Date().toISOString(),
      });
      expect(highAlert).not.toBeNull();
      expect(highAlert?.severity).toBe('high');
    });

    it('should suppress non-urgent alerts during quiet hours while preserving urgent alerts', async () => {
      const currentHour = new Date().getHours();
      await personalizedAlertsService.updateUserPreferences('user-standard', {
        minimumSeverity: 'low',
        quietHours: {
          enabled: true,
          startHour: (currentHour - 1 + 24) % 24,
          endHour: (currentHour + 2) % 24,
        },
      });

      // Medium priority alert should be suppressed by quiet hours
      const mediumAlert = await personalizedAlertsService.dispatchPersonalizedAlert('user-standard', {
        alertId: 'alert_med_1',
        type: 'weather_impact',
        priority: 'medium',
        title: 'Heavy Rain in Hinjawadi',
        message: 'Reduced visibility on bypass road',
        suggestedAction: 'Take main bridge route',
        createdAt: new Date().toISOString(),
      });
      expect(mediumAlert).toBeNull();

      // Urgent priority alert bypasses quiet hours
      const urgentAlert = await personalizedAlertsService.dispatchPersonalizedAlert('user-standard', {
        alertId: 'alert_urg_1',
        type: 'hazard_proximity',
        priority: 'urgent',
        title: 'Urgent Caution Advisory',
        message: 'Emergency incident reported nearby',
        suggestedAction: 'Move to nearest safe haven',
        createdAt: new Date().toISOString(),
      });
      expect(urgentAlert).not.toBeNull();
      expect(urgentAlert?.severity).toBe('urgent');
    });

    it('should debounce repeated alerts in the same category within cooldown window', async () => {
      await personalizedAlertsService.updateUserPreferences('user-standard', {
        minimumSeverity: 'low',
        quietHours: { enabled: false, startHour: 0, endHour: 6 },
        debounceCooldownMinutes: 15,
      });

      const firstAlert = await personalizedAlertsService.dispatchPersonalizedAlert('user-standard', {
        alertId: 'alert_first_1',
        type: 'stale_data_warning',
        priority: 'medium',
        title: 'Unverified Area Warning',
        message: 'FC Road pedestrian path not recently surveyed',
        suggestedAction: 'Use JM Road',
        createdAt: new Date().toISOString(),
      });
      expect(firstAlert).not.toBeNull();

      // Immediate second alert of the same type is debounced
      const secondAlert = await personalizedAlertsService.dispatchPersonalizedAlert('user-standard', {
        alertId: 'alert_second_1',
        type: 'stale_data_warning',
        priority: 'medium',
        title: 'Unverified Area Warning Reminder',
        message: 'FC Road pedestrian path not recently surveyed',
        suggestedAction: 'Use JM Road',
        createdAt: new Date().toISOString(),
      });
      expect(secondAlert).toBeNull();
    });

    it('should record volunteer feedback and dismissal', async () => {
      const recorded = await personalizedAlertsService.recordAlertFeedback(
        'user-standard',
        'alert_first_1',
        'helpful'
      );
      expect(recorded).toBe(true);

      const dismissed = await personalizedAlertsService.dismissAlert('user-standard', 'alert_first_1');
      expect(dismissed).toBe(true);
    });
  });

  describe('4. Pune Pilot Platform & Disaggregated AI Model Monitoring', () => {
    it('should register a pilot participant with mandatory consent and cohort assignment', async () => {
      const participant = await pilotPlatformService.registerParticipant(
        'volunteer_test_01',
        'pune_it_commuter',
        'hinjawadi',
        true
      );

      expect(participant.id).toBeDefined();
      expect(participant.cohort).toBe('pune_it_commuter');
      expect(participant.pilotAreaKey).toBe('hinjawadi');
      expect(participant.hasConsented).toBe(true);
      expect(participant.isActive).toBe(true);
    });

    it('should reject participant registration without explicit consent', async () => {
      await expect(
        pilotPlatformService.registerParticipant(
          'volunteer_test_02',
          'pune_student',
          'kothrud',
          false
        )
      ).rejects.toThrow(/consent/i);
    });

    it('should return aggregated Pune pilot overview across all 5 corridors without individual user tracking', async () => {
      const overview = await pilotPlatformService.getPilotOverview();
      expect(overview.pilotCity).toContain('Pune');
      expect(overview.totalActiveParticipants).toBeGreaterThanOrEqual(100);
      expect(overview.areaSummaries.length).toBe(5);

      const areaKeys = overview.areaSummaries.map((a) => a.areaKey);
      expect(areaKeys).toContain('shivajinagar');
      expect(areaKeys).toContain('kothrud');
      expect(areaKeys).toContain('hinjawadi');
      expect(areaKeys).toContain('hadapsar');
      expect(areaKeys).toContain('viman_nagar');

      expect(overview.disclaimer).toContain('Individual live location histories are never exposed');
      expect(overview.operationalReliability.apiAvailabilityPercentage).toBeGreaterThanOrEqual(99.0);
    });

    it('should cleanly disaggregate Model Monitoring into 3 distinct evaluation tiers', async () => {
      const monitor = await pilotPlatformService.getModelMonitoringMetrics();

      // Tier 1: Synthetic benchmark
      const synthetic = monitor.metricsByCategory.syntheticBenchmark;
      expect(synthetic.sampleCount).toBe(1050);
      expect(synthetic.f1).toBe(1.0);
      expect(synthetic.caveat).toContain('synthetic');

      // Tier 2: Scenario evaluation
      const scenario = monitor.metricsByCategory.scenarioEvaluation;
      expect(scenario.sampleCount).toBe(16);
      expect(scenario.f1).toBeCloseTo(0.857, 2);
      expect(scenario.recall).toBeCloseTo(0.75, 2);
      expect(scenario.brierScore).toBeCloseTo(0.076, 2);
      expect(scenario.expectedCalibrationError).toBeCloseTo(0.248, 2);
      expect(scenario.caveat).toContain('challenge scenarios');

      // Tier 3: Live Pilot Empirical Outcomes
      const pilotOutcomes = monitor.metricsByCategory.pilotEmpiricalOutcomes;
      expect(pilotOutcomes.userReportedAccuracy).toBeCloseTo(0.969, 2);
      expect(pilotOutcomes.falseAlarmRate).toBeCloseTo(0.029, 2);
      expect(pilotOutcomes.alertHelpfulnessRatio).toBeCloseTo(0.895, 2);
      expect(pilotOutcomes.caveat).toContain('Empirical volunteer feedback');

      // Drift check
      expect(monitor.dataDriftStatus).toBe('normal');
      expect(monitor.coverageDriftDetected).toBe(false);
    });
  });

  describe('5. End-to-End API Integration Endpoints', () => {
    it('GET /api/v1/pilot/areas should return the 5 designated Pune pilot corridors', async () => {
      const res = await request(app)
        .get('/api/v1/pilot/areas')
        .set('Authorization', userToken);

      expect(res.status).toBe(200);
      expect(res.body.data.areas.length).toBe(5);
      expect(res.body.data.areas[0].displayName).toBeDefined();
      expect(res.body.data.areas[0].dataCoveragePercentage).toBeGreaterThan(0);
    });

    it('POST /api/v1/pilot/participants/register should enroll authenticated user', async () => {
      const res = await request(app)
        .post('/api/v1/pilot/participants/register')
        .set('Authorization', userToken)
        .send({
          cohort: 'pune_student',
          pilotAreaKey: 'kothrud',
          hasConsented: true,
        });

      expect(res.status).toBe(201);
      expect(res.body.data.cohort).toBe('pune_student');
      expect(res.body.data.hasConsented).toBe(true);
    });

    it('GET /api/v1/pilot/overview should enforce RBAC (403 for user, 200 for admin)', async () => {
      // Standard user rejected
      const forbiddenRes = await request(app)
        .get('/api/v1/pilot/overview')
        .set('Authorization', userToken);

      expect(forbiddenRes.status).toBe(403);

      // Administrator allowed
      const adminRes = await request(app)
        .get('/api/v1/pilot/overview')
        .set('Authorization', adminToken);

      expect(adminRes.status).toBe(200);
      expect(adminRes.body.data.pilotName).toContain('Pune Pilot');
      expect(adminRes.body.data.totalActiveParticipants).toBeGreaterThanOrEqual(100);
    });

    it('GET /api/v1/pilot/model-monitor should return 3-tier metrics for admin', async () => {
      const res = await request(app)
        .get('/api/v1/pilot/model-monitor')
        .set('Authorization', adminToken);

      expect(res.status).toBe(200);
      expect(res.body.data.metricsByCategory.syntheticBenchmark).toBeDefined();
      expect(res.body.data.metricsByCategory.scenarioEvaluation).toBeDefined();
      expect(res.body.data.metricsByCategory.pilotEmpiricalOutcomes).toBeDefined();
    });

    it('GET & PATCH /api/v1/threat/alert-preferences should manage user alert preferences', async () => {
      const getRes = await request(app)
        .get('/api/v1/threat/alert-preferences')
        .set('Authorization', userToken);

      expect(getRes.status).toBe(200);
      expect(getRes.body.data.userId).toBe('user-standard');

      const patchRes = await request(app)
        .patch('/api/v1/threat/alert-preferences')
        .set('Authorization', userToken)
        .send({
          minimumSeverity: 'medium',
          quietHours: {
            enabled: true,
            startHour: 23,
            endHour: 6,
          },
        });

      expect(patchRes.status).toBe(200);
      expect(patchRes.body.data.minimumSeverity).toBe('medium');
      expect(patchRes.body.data.quietHours.startHour).toBe(23);
    });

    it('POST /api/v1/threat/alerts/:id/feedback should record feedback via API', async () => {
      const res = await request(app)
        .post('/api/v1/threat/alerts/alert_fc_road_01/feedback')
        .set('Authorization', userToken)
        .send({
          feedback: 'helpful',
          comment: 'Good reminder on dark lane',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.recorded).toBe(true);
    });
  });
});
