import request from 'supertest';
import { app } from '../src/app';

const mockStore: Record<string, Record<string, any>> = {
  users: {},
  trustedContacts: {},
  trustedCircles: {},
  communities: {},
  communityMembers: {},
  posts: {},
  comments: {},
  votes: {},
  conversations: {},
  messages: {},
  karmaTransactions: {},
  auditLogs: {},
  userReports: {},
  events: {},
  eventParticipants: {},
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
      orderBy: jest.fn((field: string, dir: string) => {
        return createQuery(collectionName, filters);
      }),
      limit: jest.fn((limitNum: number) => {
        return {
          get: jest.fn(async () => {
            const col = getCollection(collectionName);
            let items = Object.values(col);

            for (const f of filters) {
              if (f.op === '==') {
                items = items.filter((it) => it[f.field] === f.val);
              } else if (f.op === 'array-contains') {
                items = items.filter((it) => Array.isArray(it[f.field]) && it[f.field].includes(f.val));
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
          } else if (f.op === 'array-contains') {
            items = items.filter((it) => Array.isArray(it[f.field]) && it[f.field].includes(f.val));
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
      delete: (ref: any) => {
        if (ref.delete) ref.delete();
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
      throw new Error('Invalid token');
    }),
  };

  return {
    firebaseAdmin: {},
    db: mockDb,
    auth: mockAuth,
    storage: jest.fn(() => ({})),
    messaging: jest.fn(() => ({})),
    appCheck: { verifyToken: jest.fn(async () => {}) },
  };
});

describe('Phase 2: Contacts, Community & Messaging Tests', () => {
  beforeAll(async () => {
    // Setup test users in user store
    mockStore.users['user_1'] = {
      userId: 'user_1',
      fullName: 'Pooja Sharma',
      username: 'pooja_s',
      roles: ['user'],
      karmaPoints: 20,
      blockedUserIds: [],
      privacySettings: { activePreset: 'friends_first' },
      accountStatus: 'active',
    };

    mockStore.users['user_2'] = {
      userId: 'user_2',
      fullName: 'Sneha Patel',
      username: 'sneha_p',
      roles: ['user'],
      karmaPoints: 15,
      blockedUserIds: [],
      privacySettings: { activePreset: 'friends_first' },
      accountStatus: 'active',
    };
  });

  describe('Trusted Contacts & Circles', () => {
    let createdContactId: string;

    it('should add a trusted contact with emergency permissions', async () => {
      const res = await request(app)
        .post('/api/v1/contacts')
        .set('Authorization', 'Bearer user1-token')
        .send({
          name: 'Sneha Patel',
          phoneNumber: '+919876543210',
          relationship: 'friend',
          isPrimaryEmergencyContact: true,
          canReceiveSOS: true,
          canViewLocationOnRed: true,
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('Sneha Patel');
      expect(res.body.data.isPrimaryEmergencyContact).toBe(true);
      createdContactId = res.body.data.id;
    });

    it('should create a trusted circle', async () => {
      const res = await request(app)
        .post('/api/v1/circles')
        .set('Authorization', 'Bearer user1-token')
        .send({
          name: 'Hostel Wingies',
          memberContactIds: [createdContactId],
          autoAlertOnAmber: true,
          autoAlertOnRed: true,
        });

      expect(res.status).toBe(201);
      expect(res.body.data.name).toBe('Hostel Wingies');
      expect(res.body.data.memberContactIds).toContain(createdContactId);
    });

    it('should update privacy preset to private_outing and apply restrictions', async () => {
      const res = await request(app)
        .patch('/api/v1/privacy/preferences')
        .set('Authorization', 'Bearer user1-token')
        .send({
          activePreset: 'private_outing',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.activePreset).toBe('private_outing');
      expect(res.body.data.allowActivityStatus).toBe(false);
      expect(res.body.data.requireExplicitConsentForTracking).toBe(true);
    });
  });

  describe('Community & Anonymous Posting', () => {
    let commId: string;
    let anonymousPostId: string;

    it('should create a community', async () => {
      const res = await request(app)
        .post('/api/v1/communities')
        .set('Authorization', 'Bearer user1-token')
        .send({
          name: 'Pune Night Commuters',
          description: 'Safe transit discussions and late night bus station alerts in Pune',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.slug).toBe('pune-night-commuters');
      commId = res.body.data.id;
    });

    it('should create an anonymous post and hide author identity from public viewers', async () => {
      const res = await request(app)
        .post('/api/v1/posts')
        .set('Authorization', 'Bearer user1-token')
        .send({
          communityId: commId,
          title: 'Poor lighting near Shivajinagar Metro station after 10 PM',
          content: 'The pathway leading towards the bus stop has two non-working streetlights.',
          isAnonymous: true,
          tags: ['transit', 'lighting'],
        });

      expect(res.status).toBe(201);
      expect(res.body.data.isAnonymous).toBe(true);
      anonymousPostId = res.body.data.id;

      // Another user viewing the post must not see user_1's ID
      const viewRes = await request(app)
        .get(`/api/v1/posts/${anonymousPostId}`)
        .set('Authorization', 'Bearer user2-token');

      expect(viewRes.status).toBe(200);
      expect(viewRes.body.data.authorId).toBeUndefined();
      expect(viewRes.body.data.authorName).toBe('Verified Member');
    });

    it('should allow user2 to comment and upvote the post', async () => {
      const commentRes = await request(app)
        .post(`/api/v1/posts/${anonymousPostId}/comments`)
        .set('Authorization', 'Bearer user2-token')
        .send({
          content: 'Confirmed! I noticed the same yesterday. Please report it on the civic tab.',
          isAnonymous: false,
        });

      expect(commentRes.status).toBe(201);
      expect(commentRes.body.data.postId).toBe(anonymousPostId);

      // Upvote post
      const voteRes = await request(app)
        .post(`/api/v1/posts/${anonymousPostId}/vote`)
        .set('Authorization', 'Bearer user2-token')
        .send({
          targetType: 'post',
          voteType: 1,
        });

      expect(voteRes.status).toBe(200);
      expect(voteRes.body.data.newScore).toBe(1);
    });
  });

  describe('Messaging Module', () => {
    let convId: string;

    it('should create direct conversation between user_1 and user_2', async () => {
      const res = await request(app)
        .post('/api/v1/conversations')
        .set('Authorization', 'Bearer user1-token')
        .send({
          type: 'direct',
          participantUserIds: ['user_2'],
        });

      expect(res.status).toBe(201);
      expect(res.body.data.participantUserIds).toContain('user_1');
      expect(res.body.data.participantUserIds).toContain('user_2');
      convId = res.body.data.id;
    });

    it('should send and retrieve message in conversation', async () => {
      const sendRes = await request(app)
        .post('/api/v1/messages')
        .set('Authorization', 'Bearer user1-token')
        .send({
          conversationId: convId,
          text: 'Hey Sneha, are you reaching the library meetup on time?',
        });

      expect(sendRes.status).toBe(201);
      expect(sendRes.body.data.text).toContain('library meetup');

      const listRes = await request(app)
        .get(`/api/v1/conversations/${convId}/messages`)
        .set('Authorization', 'Bearer user2-token');

      expect(listRes.status).toBe(200);
      expect(listRes.body.data.length).toBeGreaterThan(0);
      expect(listRes.body.data[0].senderId).toBe('user_1');
    });
  });
});
