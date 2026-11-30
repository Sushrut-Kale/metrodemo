import request from 'supertest';
import { app } from '../src/app';
import { dataErasureService } from '../src/services/dataErasure.service';
import { pilotPlatformService } from '../src/services/pilotPlatform.service';
import { emergencyService } from '../src/modules/emergency/emergency.service';

const p13Store: Record<string, Record<string, any>> = {
  users: {},
  userSettings: {},
  trustedContacts: {},
  trustedCircles: {},
  safetySessions: {},
  locationUpdates: {},
  safetyHeartbeats: {},
  emergencyAlerts: {},
  alertDeliveries: {},
  privateEvidence: {},
  notifications: {},
  consentRecords: {},
  alertFeedback: {},
  deletionJobs: {},
  auditLogs: {},
  posts: {},
  comments: {},
  infrastructureReports: {},
};

jest.mock('../src/config/firebase', () => {
  const getCol = (colName: string) => {
    if (!p13Store[colName]) {
      p13Store[colName] = {};
    }
    return p13Store[colName];
  };

  const createDocRef = (collectionName: string, id: string) => {
    return {
      id,
      _collectionName: collectionName,
      get: jest.fn(async () => {
        const col = getCol(collectionName);
        const item = col[id];
        return {
          exists: !!item,
          data: () => item,
        };
      }),
      set: jest.fn(async (data: any) => {
        const col = getCol(collectionName);
        col[id] = { ...data, id };
      }),
      update: jest.fn(async (updates: any) => {
        const col = getCol(collectionName);
        if (col[id]) {
          col[id] = { ...col[id], ...updates };
        }
      }),
      delete: jest.fn(async () => {
        const col = getCol(collectionName);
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
      limit: jest.fn((_limitNum: number) => {
        return {
          get: jest.fn(async () => {
            const col = getCol(collectionName);
            let items = Object.values(col);

            for (const f of filters) {
              if (f.op === '==') {
                items = items.filter((it) => it[f.field] === f.val);
              } else if (f.op === 'in') {
                items = items.filter((it) => Array.isArray(f.val) && f.val.includes(it[f.field]));
              }
            }

            return {
              empty: items.length === 0,
              size: items.length,
              docs: items.map((data) => ({
                id: data.id,
                data: () => data,
                ref: createDocRef(collectionName, data.id),
                exists: true,
              })),
            };
          }),
        };
      }),
      get: jest.fn(async () => {
        const col = getCol(collectionName);
        let items = Object.values(col);

        for (const f of filters) {
          if (f.op === '==') {
            items = items.filter((it) => it[f.field] === f.val);
          } else if (f.op === 'in') {
            items = items.filter((it) => Array.isArray(f.val) && f.val.includes(it[f.field]));
          }
        }

        return {
          empty: items.length === 0,
          size: items.length,
          docs: items.map((data) => ({
            id: data.id,
            data: () => data,
            ref: createDocRef(collectionName, data.id),
            exists: true,
          })),
        };
      }),
    };
  };

  const mockBatch = {
    set: jest.fn((docRef: any, data: any) => {
      const col = getCol(docRef._collectionName || 'emergencyAlerts');
      col[docRef.id] = { ...data, id: docRef.id };
    }),
    update: jest.fn((docRef: any, updates: any) => {
      const col = getCol(docRef._collectionName || 'safetySessions');
      if (col[docRef.id]) {
        col[docRef.id] = { ...col[docRef.id], ...updates };
      }
    }),
    delete: jest.fn((docRef: any) => {
      const col = getCol(docRef._collectionName || 'safetyHeartbeats');
      delete col[docRef.id];
    }),
    commit: jest.fn(async () => {}),
  };

  const mockDb = {
    collection: jest.fn((colName: string) => {
      return {
        doc: jest.fn((id?: string) => {
          const docId = id || `auto_${Date.now()}_${Math.random().toString(36).substring(7)}`;
          const ref = createDocRef(colName, docId);
          (ref as any)._collectionName = colName;
          return ref;
        }),
        where: jest.fn((field: string, op: string, val: any) => {
          return createQuery(colName, [{ field, op, val }]);
        }),
        limit: jest.fn((num: number) => createQuery(colName).limit(num)),
        get: jest.fn(async () => createQuery(colName).get()),
        add: jest.fn(async (data: any) => {
          const docId = `auto_${Date.now()}_${Math.random().toString(36).substring(7)}`;
          const col = getCol(colName);
          col[docId] = { ...data, id: docId };
          return createDocRef(colName, docId);
        }),
      };
    }),
    batch: jest.fn(() => mockBatch),
  };

  const mockAuth = {
    verifyIdToken: jest.fn(async (token: string) => {
      const uidMatch = token.match(/mock-valid-token-for-(.+)/);
      const uid = uidMatch ? uidMatch[1] : 'p13_default_tester';
      const isAdmin = uid.includes('admin');
      return {
        uid,
        email: `${uid}@nirbhaya.internal`,
        email_verified: true,
        roles: isAdmin ? ['admin'] : ['user'],
      };
    }),
    updateUser: jest.fn(async () => {}),
    revokeRefreshTokens: jest.fn(async () => {}),
  };

  const mockStorage = {
    bucket: jest.fn(() => ({
      file: jest.fn(() => ({
        delete: jest.fn(async () => {}),
      })),
      deleteFiles: jest.fn(async () => {}),
    })),
  };

  const mockMessaging = {
    sendEachForMulticast: jest.fn(async () => ({
      successCount: 1,
      failureCount: 0,
      responses: [{ success: true }],
    })),
  };

  return {
    db: mockDb,
    auth: mockAuth,
    storage: mockStorage,
    messaging: mockMessaging,
  };
});

describe('NIRBHAYA Phase 13 — Final Backend Productisation & Remediation Verification', () => {
  const userId = 'usr_erasure_test_01';
  const authHeader = `Bearer mock-valid-token-for-${userId}`;

  beforeAll(() => {
    // Populate user profile
    p13Store.users[userId] = {
      uid: userId,
      fullName: 'Aarti Kulkarni',
      phoneNumber: '+919876543299',
      roles: ['user'],
      accountStatus: 'active',
      createdAt: { toDate: () => new Date() },
    };

    // Populate user's private evidence file
    p13Store.privateEvidence['ev_001'] = {
      id: 'ev_001',
      userId,
      title: 'Harassment audio clip',
      mediaFilePaths: [`private_evidence/${userId}/audio_01.m4a`],
      incidentTimestamp: { toDate: () => new Date() },
    };

    // Populate user's location pings and heartbeats
    p13Store.safetyHeartbeats['hb_001'] = {
      id: 'hb_001',
      userId,
      sessionId: 'sess_001',
      connectivity: 'cellular',
    };
    p13Store.locationUpdates['loc_001'] = {
      id: 'loc_001',
      userId,
      sessionId: 'sess_001',
      coordinates: { latitude: 18.52, longitude: 73.85 },
    };

    // Populate user's emergency alert
    p13Store.emergencyAlerts['alert_001'] = {
      id: 'alert_001',
      userId,
      severity: 'red',
      status: 'active',
      lastKnownLocation: { latitude: 18.52, longitude: 73.85 },
      notes: 'Urgent assistance needed',
      notifiedContacts: [{ contactId: 'guardian_99' }],
    };

    // Populate trusted contacts
    p13Store.trustedContacts['contact_001'] = {
      id: 'contact_001',
      userId,
      name: 'Father',
      phoneNumber: '+919876500000',
    };
  });

  describe('1. Durable Account Deletion & 48-Hour Data Erasure Workflow', () => {
    it('should schedule durable data erasure via DELETE /api/v1/users/me', async () => {
      const res = await request(app)
        .delete('/api/v1/users/me')
        .set('Authorization', authHeader)
        .send({ reason: 'Pilot trial concluded' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.jobId).toBeDefined();
      expect(res.body.data.status).toBe('pending');
      expect(res.body.data.scheduledFor).toBeDefined();
    });

    it('should execute physical data erasure and scrub private evidence, heartbeats, and contacts', async () => {
      // Ensure target records exist for erasure execution
      p13Store.privateEvidence['ev_001'] = { id: 'ev_001', userId, mediaFilePaths: [`private_evidence/${userId}/audio_01.m4a`] };
      p13Store.safetyHeartbeats['hb_001'] = { id: 'hb_001', userId, sessionId: 'sess_001' };
      p13Store.locationUpdates['loc_001'] = { id: 'loc_001', userId, sessionId: 'sess_001' };
      p13Store.trustedContacts['contact_001'] = { id: 'contact_001', userId, name: 'Father' };
      p13Store.users[userId] = { uid: userId, fullName: 'Aarti Kulkarni' };
      p13Store.emergencyAlerts['alert_001'] = {
        id: 'alert_001',
        userId,
        severity: 'red',
        lastKnownLocation: { latitude: 18.52, longitude: 73.85 },
        notes: 'Urgent assistance needed',
      };

      const jobs = Object.values(p13Store.deletionJobs);
      expect(jobs.length).toBeGreaterThan(0);
      const targetJob = jobs.find((j) => j.userId === userId);
      expect(targetJob).toBeDefined();

      const result = await dataErasureService.executeErasureJob(targetJob.id);
      expect(result.status).toBe('completed');
      expect(result.purgedCollections).toContain('privateEvidence');
      expect(result.purgedCollections).toContain('safetyHeartbeats');
      expect(result.purgedCollections).toContain('locationUpdates');
      expect(result.purgedCollections).toContain('trustedContacts');
      expect(result.purgedCollections).toContain('users');

      // Assert records were physically removed from Firestore
      expect(p13Store.privateEvidence['ev_001']).toBeUndefined();
      expect(p13Store.safetyHeartbeats['hb_001']).toBeUndefined();
      expect(p13Store.locationUpdates['loc_001']).toBeUndefined();
      expect(p13Store.trustedContacts['contact_001']).toBeUndefined();
      expect(p13Store.users[userId]).toBeUndefined();

      // Assert emergency alert was anonymized without raw coordinates or PII
      const alert = p13Store.emergencyAlerts['alert_001'];
      expect(alert.userId).toBe('anonymized_erased_user');
      expect(alert.lastKnownLocation).toBeNull();
      expect(alert.notes).toContain('REDACTED PURSUANT TO DATA ERASURE REQUEST');
    });
  });

  describe('2. Safety Sessions & Explicit Location States', () => {
    const journeyUserId = 'usr_journey_test_02';

    beforeAll(() => {
      p13Store.users[journeyUserId] = {
        uid: journeyUserId,
        fullName: 'Pooja Deshmukh',
        roles: ['user'],
      };
      p13Store.trustedContacts['contact_pooja_01'] = {
        id: 'contact_pooja_01',
        userId: journeyUserId,
        isPrimaryEmergencyContact: true,
        canReceiveSOS: true,
      };
    });

    it('should initialize safety session with PWA limitation notice and explicit location state', async () => {
      const session = await emergencyService.startSafetySession(journeyUserId, {
        destinationName: 'Swargate Metro Station',
        expectedDurationMinutes: 30,
        activeCircles: [],
        clientPlatform: 'pwa',
        initialLocation: {
          latitude: 18.501,
          longitude: 73.858,
          accuracyMeters: 8,
          connectivity: 'cellular',
        },
      });

      expect(session.clientPlatform).toBe('pwa');
      expect(session.locationState).toBe('CURRENT');
      expect(session.trackingLimitationNotice).toContain('Web browser runtime freezes background location');
    });

    it('should transition locationState to BACKGROUND_RESTRICTED when device is offline', async () => {
      const activeSessions = Object.values(p13Store.safetySessions);
      const session = activeSessions.find((s) => s.userId === journeyUserId);

      const heartbeat = await emergencyService.recordHeartbeat(journeyUserId, session.id, {
        latitude: 18.502,
        longitude: 73.859,
        accuracyMeters: 10,
        connectivity: 'offline', // Offline state
      });

      expect(heartbeat.status).toBe('heartbeat_received');
      const updatedSession = p13Store.safetySessions[session.id];
      expect(updatedSession.locationState).toBe('BACKGROUND_RESTRICTED');
    });
  });

  describe('3. Truthful SOS Delivery Statuses & Acknowledgement', () => {
    const sosUserId = 'usr_sos_truth_03';
    let alertId: string;

    beforeAll(() => {
      p13Store.users[sosUserId] = {
        uid: sosUserId,
        fullName: 'Kavita Patil',
        roles: ['user'],
      };
      p13Store.trustedContacts['contact_kavita_01'] = {
        id: 'contact_kavita_01',
        userId: sosUserId,
        name: 'Sister',
        phoneNumber: '+919876543288',
        isPrimaryEmergencyContact: true,
        canReceiveSOS: true,
        canViewLocationOnRed: true,
      };
    });

    it('should dispatch SOS and record truthful PROVIDER_ACCEPTED delivery status', async () => {
      const alert = await emergencyService.triggerSOS(sosUserId, {
        severity: 'red',
        triggerSource: 'manual_button',
        idempotencyKey: `truth_sos_${Date.now()}`,
      });

      alertId = alert.id;
      expect(alert.notifiedContacts.length).toBe(1);
      // TRUTHFUL STATUS: Provider accepted into transit (NOT falsely claimed as delivered to handset)
      expect(alert.notifiedContacts[0].deliveryStatus).toBe('PROVIDER_ACCEPTED');
      expect(alert.notifiedContacts[0].providerMessageId).toBeDefined();
    });

    it('should update to DEVICE_ACKNOWLEDGED upon recipient device pingback', async () => {
      const acknowledgedAlert = await emergencyService.acknowledgeAlert(
        alertId,
        'contact_kavita_01',
        'Received and heading to location'
      );

      expect(acknowledgedAlert.status).toBe('acknowledged');
      const contact = acknowledgedAlert.notifiedContacts.find((c) => c.contactId === 'contact_kavita_01');
      expect(contact?.deliveryStatus).toBe('DEVICE_ACKNOWLEDGED');
      expect(contact?.acknowledgedAt).toBeDefined();
    });
  });

  describe('4. Operational Observability & Health Endpoint', () => {
    it('GET /health should distinguish component status without leaking credentials', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.components).toBeDefined();
      expect(res.body.data.components.apiProcess.status).toBe('UP');
      expect(res.body.data.components.firestore.status).toBe('UP');
      expect(res.body.data.components.queue.status).toBe('UP');
      expect(res.body.data.components.externalIntegrations.openMeteo.status).toBe('UP');

      // Strict security check: no secrets, keys, or passwords present in payload
      const responseStr = JSON.stringify(res.body);
      expect(responseStr).not.toContain('AIzaSy');
      expect(responseStr).not.toContain('Secret');
      expect(responseStr).not.toContain('Key');
    });
  });

  describe('5. Pilot Dashboard Live Data & Privacy Safeguard ($k >= 5)', () => {
    it('should segregate operational metrics and dynamically query live alert feedback', async () => {
      // Record genuine feedback
      p13Store.alertFeedback['fb_01'] = {
        id: 'fb_01',
        feedbackType: 'helpful',
      };
      p13Store.alertFeedback['fb_02'] = {
        id: 'fb_02',
        feedbackType: 'helpful',
      };
      p13Store.alertFeedback['fb_03'] = {
        id: 'fb_03',
        feedbackType: 'unnecessary',
      };

      const overview = await pilotPlatformService.getPilotOverview();
      expect(overview.alertFeedbackSummary).toBeDefined();
      expect(overview.alertFeedbackSummary.helpfulCount).toBe(2);
      expect(overview.alertFeedbackSummary.unnecessaryCount).toBe(1);
      expect(overview.alertFeedbackSummary.dataClassification).toBe('REAL_OPERATIONAL_DATA');
      expect(overview.alertFeedbackSummary.helpfulnessPercentage).toBe(66.7);
    });
  });
});
