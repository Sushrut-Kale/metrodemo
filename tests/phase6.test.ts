import request from 'supertest';
import { app } from '../src/app';

const mockStore: Record<string, Record<string, any>> = {
  users: {},
  infrastructureReports: {},
  reportVerifications: {},
  privateEvidence: {},
  civicCases: {},
  civicOrganisations: {},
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
        const id = docId || `doc_${Date.now()}_${Math.random().toString(36).substring(7)}`;
        return createDocRef(collectionName, id);
      }),
      ...createQuery(collectionName),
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
      if (token === 'user2-token') {
        return { uid: 'user_2', email: 'user2@example.com' };
      }
      if (token === 'civic-agent-token') {
        return { uid: 'civic_agent_1', email: 'officer@pmc.gov.in', roles: ['civic_agent'] };
      }
      throw new Error('Invalid token');
    }),
  };

  const mockStorage = {
    bucket: jest.fn(() => ({
      file: jest.fn((path: string) => ({
        getSignedUrl: jest.fn(async () => [`https://storage.googleapis.com/signed/${path}?token=exp15m`]),
      })),
    })),
  };

  return {
    firebaseAdmin: {},
    db: mockDb,
    auth: mockAuth,
    storage: mockStorage,
    messaging: jest.fn(() => ({})),
    appCheck: { verifyToken: jest.fn(async () => {}) },
  };
});

describe('Phase 6: Incident Reporting, Private Evidence & Civic Dashboard Tests', () => {
  beforeAll(async () => {
    mockStore.users['user_1'] = {
      userId: 'user_1',
      fullName: 'Aarohi Deshmukh',
      roles: ['user'],
      accountStatus: 'active',
    };

    mockStore.users['user_2'] = {
      userId: 'user_2',
      fullName: 'Priya Verma',
      roles: ['user'],
      accountStatus: 'active',
    };

    mockStore.users['civic_agent_1'] = {
      userId: 'civic_agent_1',
      fullName: 'Officer S. Shinde',
      roles: ['civic_agent'],
      accountStatus: 'active',
    };
  });

  describe('Infrastructure Reporting & Community Verification', () => {
    let reportId: string;

    it('should submit an anonymous infrastructure report', async () => {
      const res = await request(app)
        .post('/api/v1/reports')
        .set('Authorization', 'Bearer user1-token')
        .send({
          issueType: 'broken_streetlight',
          title: '3 non-functional lights near bus terminal',
          description: 'Dark area between terminal gate 2 and auto stand.',
          locationName: 'Swargate Bus Terminal, Pune',
          latitude: 18.5018,
          longitude: 73.8585,
          isAnonymous: true,
        });

      expect(res.status).toBe(201);
      expect(res.body.data.isAnonymous).toBe(true);
      expect(res.body.data.issueType).toBe('broken_streetlight');
      reportId = res.body.data.id;
    });

    it('should mask reporter identity when viewed by other users', async () => {
      const res = await request(app)
        .get(`/api/v1/reports/${reportId}`)
        .set('Authorization', 'Bearer user2-token');

      expect(res.status).toBe(200);
      expect(res.body.data.reporterUserId).toBeUndefined();
      expect(res.body.data.reporterName).toBe('Concerned Citizen');
    });

    it('should record community verification confirmation from another user', async () => {
      const res = await request(app)
        .post(`/api/v1/reports/${reportId}/verify`)
        .set('Authorization', 'Bearer user2-token')
        .send({
          isConfirming: true,
          comment: 'Verified in person today at 8 PM',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.upvotes).toBe(2);
    });
  });

  describe('Private Evidence Vault', () => {
    let evidenceId: string;

    it('should store encrypted private incident evidence strictly isolated for user', async () => {
      const res = await request(app)
        .post('/api/v1/evidence')
        .set('Authorization', 'Bearer user1-token')
        .send({
          title: 'Harassment on Route 42 Bus',
          incidentType: 'verbal_harassment',
          notesEncrypted: 'AES_ENCRYPTED_PAYLOAD_EVIDENCE_DOC',
          mediaFilePaths: ['private_evidence/user_1/audio_note_01.m4a'],
          incidentTimestamp: new Date().toISOString(),
          retentionDays: 180,
        });

      expect(res.status).toBe(201);
      expect(res.body.data.userId).toBe('user_1');
      evidenceId = res.body.data.id;
    });

    it('should prevent another user from accessing private evidence (403 Forbidden)', async () => {
      const res = await request(app)
        .get(`/api/v1/evidence/${evidenceId}`)
        .set('Authorization', 'Bearer user2-token');

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('EVIDENCE_FORBIDDEN');
    });

    it('should retrieve private evidence with short-lived signed URL for owner', async () => {
      const res = await request(app)
        .get(`/api/v1/evidence/${evidenceId}`)
        .set('Authorization', 'Bearer user1-token');

      expect(res.status).toBe(200);
      expect(res.body.data.signedMediaUrls.length).toBe(1);
      expect(res.body.data.signedMediaUrls[0]).toContain('signed');
    });
  });

  describe('Civic Institutional Dashboard & RBAC', () => {
    let civicCaseId: string;

    it('should return aggregated metrics without exposing individual user data', async () => {
      const res = await request(app)
        .get('/api/v1/civic/dashboard')
        .set('Authorization', 'Bearer civic-agent-token');

      expect(res.status).toBe(200);
      expect(res.body.data.aggregatedMetrics).toBeDefined();
      expect(res.body.data.recurringHotspots).toBeDefined();
      expect(res.body.data.privacyNotice).toContain('strict institutional isolation');
    });

    it('should reject normal user from creating a civic case (RBAC 403 Forbidden)', async () => {
      const res = await request(app)
        .post('/api/v1/civic/cases')
        .set('Authorization', 'Bearer user1-token') // Non-civic role
        .send({
          reportId: 'rep_123',
          organisationId: 'pmc_pune',
        });

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('INSUFFICIENT_ROLE');
    });

    it('should allow authorized civic agent to create and update resolution case', async () => {
      // Find a report from mock store
      const anyReport = Object.values(mockStore.infrastructureReports)[0];

      const createRes = await request(app)
        .post('/api/v1/civic/cases')
        .set('Authorization', 'Bearer civic-agent-token')
        .send({
          reportId: anyReport.id,
          organisationId: 'pmc_pune',
          assignedOfficerName: 'Junior Engineer K. Patil',
          priority: 'high',
        });

      expect(createRes.status).toBe(201);
      expect(createRes.body.data.caseNumber).toBeDefined();
      expect(createRes.body.data.status).toBe('assigned');
      civicCaseId = createRes.body.data.id;

      // Close case with resolution evidence
      const updateRes = await request(app)
        .patch(`/api/v1/civic/cases/${civicCaseId}`)
        .set('Authorization', 'Bearer civic-agent-token')
        .send({
          status: 'closed',
          resolutionNotes: '3 LED streetlights installed and energized by PMC electrical department.',
          correctiveEvidenceUrls: ['https://storage.googleapis.com/civic/proof_01.jpg'],
        });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.status).toBe('closed');
      expect(mockStore.infrastructureReports[anyReport.id].civicStatus).toBe('resolved');
    });
  });
});
