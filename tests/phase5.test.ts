import request from 'supertest';
import { app } from '../src/app';

const mockStore: Record<string, Record<string, any>> = {
  users: {},
};

jest.mock('../src/config/firebase', () => {
  return {
    firebaseAdmin: {},
    db: {
      collection: jest.fn((colName: string) => ({
        doc: jest.fn((id: string) => ({
          get: jest.fn(async () => {
            const item = mockStore[colName]?.[id];
            return { exists: !!item, data: () => item };
          }),
        })),
      })),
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

describe('Phase 5: Multilingual AI Services & Moderation Tests', () => {
  beforeAll(async () => {
    mockStore.users['user_1'] = {
      userId: 'user_1',
      fullName: 'Aarohi Deshmukh',
      roles: ['user'],
      accountStatus: 'active',
    };
  });

  describe('POST /api/v1/ai/translate', () => {
    it('should translate safety text between English, Hindi and Marathi', async () => {
      const resHi = await request(app)
        .post('/api/v1/ai/translate')
        .set('Authorization', 'Bearer user1-token')
        .send({
          text: 'Help me',
          targetLanguage: 'hi',
        });

      expect(resHi.status).toBe(200);
      expect(resHi.body.success).toBe(true);
      expect(resHi.body.data.translatedText).toBe('मेरी मदद करो');

      const resMr = await request(app)
        .post('/api/v1/ai/translate')
        .set('Authorization', 'Bearer user1-token')
        .send({
          text: 'Help me',
          targetLanguage: 'mr',
        });

      expect(resMr.status).toBe(200);
      expect(resMr.body.data.translatedText).toBe('मला मदत करा');
    });
  });

  describe('POST /api/v1/ai/moderate', () => {
    it('should approve safe community content', async () => {
      const res = await request(app)
        .post('/api/v1/ai/moderate')
        .set('Authorization', 'Bearer user1-token')
        .send({
          content: 'The streetlights near FC Road are bright and there are police patrol vans present.',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.isSafe).toBe(true);
      expect(res.body.data.suggestedAction).toBe('approve');
    });

    it('should flag toxic or harassing content for review', async () => {
      const res = await request(app)
        .post('/api/v1/ai/moderate')
        .set('Authorization', 'Bearer user1-token')
        .send({
          content: 'We should attack and harass people at that spot',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.isSafe).toBe(false);
      expect(res.body.data.suggestedAction).toBe('flag_for_review');
    });
  });

  describe('POST /api/v1/ai/structure-report', () => {
    it('should structure raw unstructured natural language into categorized civic report', async () => {
      const res = await request(app)
        .post('/api/v1/ai/structure-report')
        .set('Authorization', 'Bearer user1-token')
        .send({
          rawText: 'Three streetlights are broken and completely dark near the bus stop in Deccan Gymkhana',
          preferredLanguage: 'en',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.isAiGenerated).toBe(true);
      expect(res.body.data.issueType).toBe('dark_stretch');
      expect(res.body.data.originalText).toBeDefined();
    });
  });

  describe('POST /api/v1/ai/transcribe', () => {
    it('should accept audio base64 and return transcript', async () => {
      const res = await request(app)
        .post('/api/v1/ai/transcribe')
        .set('Authorization', 'Bearer user1-token')
        .send({
          audioBase64: 'UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=',
          mimeType: 'audio/wav',
        });

      expect(res.status).toBe(200);
      expect(res.body.data.transcript).toBeDefined();
      expect(res.body.data.confidence).toBeGreaterThan(0.8);
    });
  });
});
