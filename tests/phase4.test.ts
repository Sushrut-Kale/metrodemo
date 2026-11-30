import request from 'supertest';
import { app } from '../src/app';

const mockStore: Record<string, Record<string, any>> = {
  users: {},
  assistancePoints: {},
  infrastructureReports: {},
};

jest.mock('../src/config/firebase', () => {
  const getCollection = (colName: string) => {
    if (!mockStore[colName]) {
      mockStore[colName] = {};
    }
    return mockStore[colName];
  };

  const createQuery = (
    collectionName: string,
    filters: Array<{ field: string; op: string; val: any }> = []
  ): any => {
    return {
      where: jest.fn((field: string, op: string, val: any) => {
        return createQuery(collectionName, [...filters, { field, op, val }]);
      }),
      limit: jest.fn((limitNum: number) => ({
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
          return { empty: docs.length === 0, size: docs.length, docs };
        }),
      })),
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
        return { empty: docs.length === 0, size: docs.length, docs };
      }),
    };
  };

  const createCollectionRef = (collectionName: string) => {
    return {
      doc: jest.fn((docId?: string) => {
        const id = docId || `doc_${Date.now()}`;
        return {
          id,
          get: jest.fn(async () => {
            const col = getCollection(collectionName);
            const item = col[id];
            return { exists: !!item, data: () => item };
          }),
        };
      }),
      ...createQuery(collectionName),
    };
  };

  return {
    firebaseAdmin: {},
    db: {
      collection: jest.fn((name: string) => createCollectionRef(name)),
      settings: jest.fn(),
    },
    auth: {
      verifyIdToken: jest.fn(async (token: string) => {
        if (token === 'user1-token') {
          return { uid: 'user_1', email: 'user1@example.com' };
        }
        throw new Error('Invalid token');
      }),
    },
    storage: jest.fn(() => ({})),
    messaging: jest.fn(() => ({})),
    appCheck: { verifyToken: jest.fn(async () => {}) },
  };
});

describe('Phase 4: Maps, Emergency Helplines & Assistance Points Tests', () => {
  beforeAll(async () => {
    mockStore.users['user_1'] = {
      userId: 'user_1',
      fullName: 'Ananya Roy',
      accountStatus: 'active',
      roles: ['user'],
    };

    // Seed verified assistance points
    mockStore.assistancePoints['point_1'] = {
      id: 'point_1',
      name: 'Shivajinagar Police Station',
      category: 'police_station',
      coordinates: { latitude: 18.5314, longitude: 73.8446 },
      address: 'Near Pune District Court, Shivajinagar, Pune',
      city: 'Pune',
      state: 'Maharashtra',
      phoneNumbers: ['020-25501234'],
      emergencyHelpline: '112',
      operatingHours: '24/7',
      isVerified: true,
      source: 'Maharashtra Police Official Registry',
    };

    mockStore.assistancePoints['point_2'] = {
      id: 'point_2',
      name: 'Sakhi One Stop Centre (Sassoon General Hospital)',
      category: 'one_stop_centre',
      coordinates: { latitude: 18.5262, longitude: 73.8744 },
      address: 'Sassoon Hospital Campus, Station Road, Pune',
      city: 'Pune',
      state: 'Maharashtra',
      phoneNumbers: ['020-26128000'],
      emergencyHelpline: '181',
      operatingHours: '24/7',
      isVerified: true,
      source: 'Ministry of Women and Child Development Registry',
    };
  });

  describe('GET /api/v1/maps/nearby', () => {
    it('should return nearby verified facilities and national emergency helplines', async () => {
      const res = await request(app)
        .get('/api/v1/maps/nearby?latitude=18.5300&longitude=73.8440&radiusMeters=5000')
        .set('Authorization', 'Bearer user1-token');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.facilities.length).toBeGreaterThan(0);
      expect(res.body.data.facilities[0].name).toBe('Shivajinagar Police Station');
      expect(res.body.data.facilities[0].directCallingAction).toBe('tel:112');
      expect(res.body.data.facilities[0].distanceMeters).toBeDefined();

      // Check National Helplines present
      const helplines = res.body.data.nationalHelplines;
      expect(helplines.some((h: any) => h.number === '112')).toBe(true);
      expect(helplines.some((h: any) => h.number === '181')).toBe(true);
    });
  });

  describe('GET /api/v1/maps/routes', () => {
    it('should calculate route comparison with observations and safety disclaimers', async () => {
      const res = await request(app)
        .get('/api/v1/maps/routes?originLat=18.5300&originLng=73.8440&destLat=18.5200&destLng=73.8500&travelMode=walking')
        .set('Authorization', 'Bearer user1-token');

      expect(res.status).toBe(200);
      expect(res.body.data.routes.length).toBeGreaterThan(0);
      const mainRoute = res.body.data.routes[0];
      expect(mainRoute.conditionObservations).toBeDefined();
      expect(mainRoute.conditionObservations.wellLitStreetsPercentage).toBeDefined();
      expect(mainRoute.safetyDisclaimer).toContain('NIRBHAYA never claims that any route is completely safe');
    });
  });

  describe('GET /api/v1/maps/assistance-points', () => {
    it('should search assistance points directory by city and category', async () => {
      const res = await request(app)
        .get('/api/v1/maps/assistance-points?city=Pune&category=one_stop_centre')
        .set('Authorization', 'Bearer user1-token');

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].name).toContain('Sakhi One Stop Centre');
      expect(res.body.data[0].emergencyHelpline).toBe('181');
    });
  });
});
