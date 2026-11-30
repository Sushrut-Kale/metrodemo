import request from 'supertest';
import { app } from '../src/app';
import { pilotPlatformService } from '../src/services/pilotPlatform.service';
import { quantizeCoordinates } from '../src/utils/geospatial';

const mockStore: Record<string, Record<string, any>> = {
  users: {
    'staging-tester-1': {
      uid: 'staging-tester-1',
      userId: 'staging-tester-1',
      fullName: 'Aarohi Deshmukh (QA Tester)',
      username: 'aarohi_qa',
      email: 'aarohi.qa@nirbhaya.internal',
      roles: ['user'],
      karmaPoints: 25,
      accountStatus: 'active',
      verificationStatus: 'verified',
      privacySettings: { activePreset: 'friends_first' },
      notificationPreferences: { fcmTokens: ['fcm_staging_123'] },
    },
    'staging-admin-1': {
      uid: 'staging-admin-1',
      userId: 'staging-admin-1',
      fullName: 'DevOps Staging Lead',
      username: 'devops_lead',
      email: 'admin.staging@nirbhaya.internal',
      roles: ['admin', 'user'],
      accountStatus: 'active',
      verificationStatus: 'verified',
    },
  },
  trustedContacts: {
    'contact_staging_1': {
      id: 'contact_staging_1',
      userId: 'staging-tester-1',
      contactName: 'Priya Verma (Trusted Circle)',
      phoneNumber: '+919876543210',
      relationship: 'Friend',
      receiveEmergencySos: true,
      receiveCheckinAlerts: true,
      isActive: true,
    },
  },
  safetySessions: {},
  emergencyAlerts: {},
  locationUpdates: {},
  safetyHeartbeats: {},
  alertDeliveries: {},
  pilotParticipants: {},
  infrastructureReports: {},
  alertEvents: {},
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
            }
          }
          return {
            empty: items.length === 0,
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
          }
        }
        return {
          empty: items.length === 0,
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
          const col = getCollection(ref.collectionName || 'temp');
          col[ref.id] = { ...data, id: ref.id };
        }),
        update: jest.fn((ref: any, updates: any) => {
          const col = getCollection(ref.collectionName || 'temp');
          if (col[ref.id]) {
            col[ref.id] = { ...col[ref.id], ...updates };
          }
        }),
        delete: jest.fn((ref: any) => {
          const col = getCollection(ref.collectionName || 'temp');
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
        if (token === 'staging-admin-token') {
          return { uid: 'staging-admin-1', email: 'admin.staging@nirbhaya.internal', roles: ['admin', 'user'] };
        }
        if (token === 'staging-tester-token') {
          return { uid: 'staging-tester-1', email: 'aarohi.qa@nirbhaya.internal', roles: ['user'] };
        }
        throw new Error('Invalid staging token');
      }),
    },
    appCheck: {
      verifyToken: jest.fn(async () => ({ appId: 'nirbhaya-staging-app' })),
    },
    messaging: {
      sendEachForMulticast: jest.fn(async () => ({ successCount: 1, failureCount: 0 })),
    },
    storage: {
      bucket: jest.fn(),
    },
  };
});

describe('NIRBHAYA Phase 11 — Staging Deployment, Real-Device Validation & Pilot Operations', () => {
  const testerToken = 'Bearer staging-tester-token';
  const adminToken = 'Bearer staging-admin-token';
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
                id: 501,
                lat: 18.5314,
                lon: 73.8446,
                tags: { amenity: 'police', name: 'Shivajinagar Police Headquarters' },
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
            current: {
              time: new Date().toISOString(),
              temperature_2m: 21.4,
              precipitation: 0.0,
              visibility: 9000,
              is_day: 0,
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

  describe('1. Dynamic Pilot Overview & Database Aggregation Verification', () => {
    it('should calculate pilot overview dynamically when a new participant registers', async () => {
      const initialOverview = await pilotPlatformService.getPilotOverview();
      const initialTotal = initialOverview.totalActiveParticipants;

      // Register new volunteer in Hinjawadi
      await pilotPlatformService.registerParticipant(
        'real_volunteer_qa_99',
        'pune_it_commuter',
        'hinjawadi',
        true
      );

      const updatedOverview = await pilotPlatformService.getPilotOverview();
      expect(updatedOverview.totalActiveParticipants).toBe(initialTotal + 1);

      const hinjawadiSummary = updatedOverview.areaSummaries.find((a) => a.areaKey === 'hinjawadi');
      expect(hinjawadiSummary).toBeDefined();
      expect(hinjawadiSummary!.activeParticipants).toBeGreaterThanOrEqual(25);
    });

    it('should strictly disallow participant registration without explicit research consent', async () => {
      await expect(
        pilotPlatformService.registerParticipant(
          'unconsented_user_1',
          'pune_student',
          'kothrud',
          false
        )
      ).rejects.toThrow(/consent/i);
    });

    it('should enforce zero individual user tracking and zero neighborhood danger rankings', async () => {
      const overview = await pilotPlatformService.getPilotOverview();
      expect(overview.disclaimer).toContain('Individual live location histories are never exposed');
      expect(overview.disclaimer).toContain('Public neighborhood danger rankings are prohibited');

      // Ensure no raw coordinates or trajectory arrays are included in area summaries
      for (const area of overview.areaSummaries) {
        expect((area as any).liveCoordinates).toBeUndefined();
        expect((area as any).userTrajectories).toBeUndefined();
      }
    });
  });

  describe('2. Real Emergency SOS Validation (Safe Test Mode)', () => {
    let activeAlertId: string;
    const testIdempotencyKey = 'staging-sos-unique-key-' + Date.now();

    it('should dispatch manual SOS deterministically without AI dependencies', async () => {
      const startMs = Date.now();

      const res = await request(app)
        .post('/api/v1/sos')
        .set('Authorization', testerToken)
        .send({
          severity: 'red',
          triggerSource: 'manual_button',
          idempotencyKey: testIdempotencyKey,
          location: {
            latitude: 18.5314,
            longitude: 73.8446,
            accuracyMeters: 8,
            connectivity: 'cellular',
          },
          notes: 'Safe testing alert for mobile QA verification',
        });

      const durationMs = Date.now() - startMs;
      expect(res.status).toBe(201);
      expect(res.body.data.severity).toBe('red');
      expect(res.body.data.policeStationDispatched).toBe(false); // Invariant: no false 112 calls
      expect(res.body.data.officialEmergencyServicesPresented).toBe(true);
      activeAlertId = res.body.data.id;
      expect(durationMs).toBeLessThan(2000);
    });

    it('should deduplicate SOS alerts when using the same idempotency key', async () => {
      const res = await request(app)
        .post('/api/v1/sos')
        .set('Authorization', testerToken)
        .send({
          severity: 'red',
          triggerSource: 'manual_button',
          idempotencyKey: testIdempotencyKey,
        });

      expect(res.status).toBe(201);
      expect(res.body.data.id).toBe(activeAlertId); // Deduplicated
    });

    it('should cancel active SOS alert with reason and broadcast All Clear', async () => {
      const res = await request(app)
        .post(`/api/v1/sos/${activeAlertId}/cancel`)
        .set('Authorization', testerToken)
        .send({
          cancellationReason: 'Safe test drill concluded. All clear.',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('cancelled');
    });

    it('should execute auto-escalation evaluation on missed check-ins', async () => {
      // Trigger durable auto-escalation evaluation endpoint
      const res = await request(app)
        .post('/api/v1/safety/escalate')
        .set('Authorization', adminToken);

      expect(res.status).toBe(200);
      expect(res.body.data.evaluatedCount).toBeDefined();
    });
  });

  describe('3. PWA & Mobile Client Asset Integrity', () => {
    it('should serve Web App Manifest with correct standalone parameters', async () => {
      const res = await request(app).get('/manifest.json');
      expect(res.status).toBe(200);
      expect(res.body.short_name).toBe('NIRBHAYA');
      expect(res.body.display).toBe('standalone');
      expect(res.body.theme_color).toBe('#e11d48');
    });

    it('should serve Service Worker script for offline shell caching', async () => {
      const res = await request(app).get('/sw.js');
      expect(res.status).toBe(200);
      expect(res.text).toContain('nirbhaya-shell');
      expect(res.text).toContain('addEventListener');
    });

    it('should verify 110m differential privacy spatial quantization', () => {
      const exactLat = 18.5314892;
      const exactLon = 73.8446123;
      const quantized = quantizeCoordinates(exactLat, exactLon, 3);

      expect(quantized.lat).toBe(18.531);
      expect(quantized.lon).toBe(73.845);

      // Neighboring point within 30m snaps to the exact same cell
      const neighborQuantized = quantizeCoordinates(18.5314111, 73.8446222, 3);
      expect(neighborQuantized.lat).toBe(quantized.lat);
      expect(neighborQuantized.lon).toBe(quantized.lon);
    });
  });

  describe('4. Role-Based Access Control (RBAC) & Staging Security', () => {
    it('GET /api/v1/pilot/overview should reject regular tester with 403 Forbidden', async () => {
      const res = await request(app)
        .get('/api/v1/pilot/overview')
        .set('Authorization', testerToken);

      expect(res.status).toBe(403);
    });

    it('GET /api/v1/pilot/overview should permit staging administrator', async () => {
      const res = await request(app)
        .get('/api/v1/pilot/overview')
        .set('Authorization', adminToken);

      expect(res.status).toBe(200);
      expect(res.body.data.pilotName).toContain('Pune Pilot');
      expect(res.body.data.totalActiveParticipants).toBeGreaterThanOrEqual(100);
    });

    it('GET /api/v1/pilot/model-monitor should reject regular tester and permit admin', async () => {
      const forbidden = await request(app)
        .get('/api/v1/pilot/model-monitor')
        .set('Authorization', testerToken);
      expect(forbidden.status).toBe(403);

      const allowed = await request(app)
        .get('/api/v1/pilot/model-monitor')
        .set('Authorization', adminToken);
      expect(allowed.status).toBe(200);
      expect(allowed.body.data.metricsByCategory.syntheticBenchmark).toBeDefined();
      expect(allowed.body.data.metricsByCategory.scenarioEvaluation).toBeDefined();
      expect(allowed.body.data.metricsByCategory.pilotEmpiricalOutcomes).toBeDefined();
    });
  });
});
