import request from 'supertest';
import { app } from '../src/app';

const mockStore: Record<string, Record<string, any>> = {
  users: {},
  trustedContacts: {},
  safetySessions: {},
  emergencyAlerts: {},
  locationUpdates: {},
  safetyHeartbeats: {},
  alertDeliveries: {},
  auditLogs: {},
  notifications: {},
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
      get: jest.fn(async () => {
        const col = getCollection(collectionName);
        const item = col[id];
        return {
          exists: !!item,
          data: () => item,
        };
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
      limit: jest.fn((limitNum: number) => {
        return {
          get: jest.fn(async () => {
            const col = getCollection(collectionName);
            let items = Object.values(col);

            for (const f of filters) {
              if (f.op === '==') {
                items = items.filter((it) => it[f.field] === f.val);
              }
            }

            const docs = items.slice(0, limitNum).map((data) => ({
              id: data.id,
              data: () => data,
            }));

            return {
              empty: docs.length === 0,
              size: docs.length,
              docs,
            };
          }),
        };
      }),
      get: jest.fn(async () => {
        const col = getCollection(collectionName);
        let items = Object.values(col);

        for (const f of filters) {
          if (f.op === '==') {
            items = items.filter((it) => it[f.field] === f.val);
          }
        }

        const docs = items.map((data) => ({
          id: data.id,
          data: () => data,
        }));

        return {
          empty: docs.length === 0,
          size: docs.length,
          docs,
        };
      }),
    };
  };

  const createCollectionRef = (collectionName: string) => {
    return {
      doc: jest.fn((docId?: string) => {
        const id = docId || `doc_${Date.now()}_${Math.random().toString(36).substring(7)}`;
        return createDocRef(collectionName, id);
      }),
      ...createQuery(collectionName),
      add: jest.fn(async (data: any) => {
        const id = `doc_${Date.now()}_${Math.random().toString(36).substring(7)}`;
        const col = getCollection(collectionName);
        col[id] = { ...data, id };
        return { id };
      }),
    };
  };

  const mockDb = {
    collection: jest.fn((name: string) => createCollectionRef(name)),
    batch: jest.fn(() => ({
      set: (ref: any, data: any) => {
        if (ref.set) ref.set(data);
      },
      update: (ref: any, data: any) => {
        if (ref.update) ref.update(data);
      },
      commit: jest.fn(async () => {}),
    })),
    settings: jest.fn(),
  };

  const mockAuth = {
    verifyIdToken: jest.fn(async (token: string) => {
      if (token === 'user1-token') {
        return { uid: 'user_1', email: 'user1@example.com' };
      }
      throw new Error('Invalid token');
    }),
  };

  const mockMessaging = {
    sendEachForMulticast: jest.fn(async () => ({ successCount: 1, failureCount: 0 })),
  };

  return {
    firebaseAdmin: {},
    db: mockDb,
    auth: mockAuth,
    storage: jest.fn(() => ({})),
    messaging: mockMessaging,
    appCheck: { verifyToken: jest.fn(async () => {}) },
  };
});

describe('Phase 3: Safety Sessions & Emergency SOS Engine Tests', () => {
  beforeAll(async () => {
    mockStore.users['user_1'] = {
      userId: 'user_1',
      fullName: 'Aarohi Deshmukh',
      username: 'aarohi_d',
      roles: ['user'],
      karmaPoints: 20,
      blockedUserIds: [],
      privacySettings: { activePreset: 'travel_mode' },
      accountStatus: 'active',
      notificationPreferences: { fcmTokens: ['fcm_token_123'] },
    };

    // Add trusted contact for user_1
    mockStore.trustedContacts['contact_1'] = {
      id: 'contact_1',
      userId: 'user_1',
      name: 'Radhika Deshmukh',
      phoneNumber: '+919876543210',
      relationship: 'family',
      isPrimaryEmergencyContact: true,
      canReceiveSOS: true,
      canViewLocationOnAmber: true,
      canViewLocationOnRed: true,
      circleIds: [],
      verificationState: 'verified',
    };
  });

  describe('Safety Session Lifecycle', () => {
    let sessionId: string;

    it('should start a safety session with scheduled checkin deadline', async () => {
      const res = await request(app)
        .post('/api/v1/safety/sessions')
        .set('Authorization', 'Bearer user1-token')
        .send({
          destinationName: 'Kothrud Bus Stand',
          expectedDurationMinutes: 30,
          activeCircles: [],
          initialLocation: {
            latitude: 18.5074,
            longitude: 73.8077,
            accuracyMeters: 8,
            connectivity: 'cellular',
          },
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('active');
      expect(res.body.data.destinationName).toBe('Kothrud Bus Stand');
      expect(res.body.data.sharingToken).toBeDefined();
      expect(res.body.data.scheduledCheckinDeadline).toBeDefined();
      sessionId = res.body.data.id;
    });

    it('should prevent starting concurrent sessions for the same user', async () => {
      const res = await request(app)
        .post('/api/v1/safety/sessions')
        .set('Authorization', 'Bearer user1-token')
        .send({
          expectedDurationMinutes: 20,
          activeCircles: [],
        });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('ACTIVE_SESSION_EXISTS');
    });

    it('should record GPS heartbeat and update last known location', async () => {
      const res = await request(app)
        .post(`/api/v1/safety/sessions/${sessionId}/heartbeat`)
        .set('Authorization', 'Bearer user1-token')
        .send({
          latitude: 18.5102,
          longitude: 73.8124,
          accuracyMeters: 5,
          batteryLevelPercent: 88,
          connectivity: 'cellular',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('heartbeat_received');
    });

    it('should extend journey duration on check-in', async () => {
      const res = await request(app)
        .post(`/api/v1/safety/sessions/${sessionId}/checkin`)
        .set('Authorization', 'Bearer user1-token')
        .send({
          status: 'extend_journey',
          extensionMinutes: 15,
        });

      expect(res.status).toBe(200);
      expect(res.body.data.severityLevel).toBe('green');
    });

    it('should end safety session and revoke sharing token', async () => {
      const res = await request(app)
        .post(`/api/v1/safety/sessions/${sessionId}/end`)
        .set('Authorization', 'Bearer user1-token')
        .send({
          reason: 'arrived_safely',
        });

      expect(res.status).toBe(200);
      expect(mockStore.safetySessions[sessionId].status).toBe('completed');
      expect(mockStore.safetySessions[sessionId].sharingToken).toBe('REVOKED');
    });
  });

  describe('Emergency SOS Engine', () => {
    let alertId: string;
    const testIdempotencyKey = 'sos-key-unique-987654';

    it('should dispatch Red Emergency SOS and notify authorized contacts', async () => {
      const res = await request(app)
        .post('/api/v1/sos')
        .set('Authorization', 'Bearer user1-token')
        .send({
          severity: 'red',
          triggerSource: 'manual_button',
          idempotencyKey: testIdempotencyKey,
          location: {
            latitude: 18.5204,
            longitude: 73.8567,
            accuracyMeters: 6,
            connectivity: 'cellular',
          },
          notes: 'Immediate danger reported',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.severity).toBe('red');
      expect(res.body.data.policeStationDispatched).toBe(false); // Verified invariant
      expect(res.body.data.officialEmergencyServicesPresented).toBe(true);
      expect(res.body.data.notifiedContacts.length).toBeGreaterThan(0);
      expect(res.body.data.notifiedContacts[0].name).toBe('Radhika Deshmukh');
      alertId = res.body.data.id;
    });

    it('should deduplicate SOS alerts when using same idempotency key', async () => {
      const duplicateRes = await request(app)
        .post('/api/v1/sos')
        .set('Authorization', 'Bearer user1-token')
        .send({
          severity: 'red',
          triggerSource: 'manual_button',
          idempotencyKey: testIdempotencyKey,
        });

      expect(duplicateRes.status).toBe(201);
      expect(duplicateRes.body.data.id).toBe(alertId); // Same alert returned without re-dispatching
    });

    it('should allow contact to acknowledge the emergency alert', async () => {
      const res = await request(app)
        .post(`/api/v1/sos/${alertId}/acknowledge`)
        .set('Authorization', 'Bearer user1-token')
        .send({
          contactId: 'contact_1',
          notes: 'I am on my way to assist',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('acknowledged');
      const contactEntry = res.body.data.notifiedContacts.find((c: any) => c.contactId === 'contact_1');
      expect(contactEntry.deliveryStatus).toBe('DEVICE_ACKNOWLEDGED');
      expect(contactEntry.acknowledgedAt).toBeDefined();
    });
  });
});
