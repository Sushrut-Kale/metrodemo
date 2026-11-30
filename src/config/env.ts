import dotenv from 'dotenv';
import path from 'path';

// Load environment variables (.env.test if NODE_ENV is test, else .env)
const envFile = process.env.NODE_ENV === 'test' ? '.env.test' : '.env';
dotenv.config({ path: path.resolve(process.cwd(), envFile) });

export const config = {
  env: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '8080', 10),
  logLevel: process.env.LOG_LEVEL || 'info',

  gcp: {
    projectId: process.env.GCP_PROJECT_ID || process.env.FIREBASE_PROJECT_ID || 'nirbhaya-safety-prod',
    storageBucket: process.env.FIREBASE_STORAGE_BUCKET || 'nirbhaya-safety-prod.appspot.com',
  },

  emulators: {
    useEmulators: process.env.USE_FIREBASE_EMULATORS === 'true',
    firestoreHost: process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080',
    authHost: process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099',
    storageHost: process.env.FIREBASE_STORAGE_EMULATOR_HOST || '127.0.0.1:9199',
  },

  security: {
    enforceAppCheck: process.env.ENFORCE_APP_CHECK === 'true',
    allowedOrigins: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : ['*'],
    rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000', 10),
    rateLimitMaxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '120', 10),
  },

  integrations: {
    googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY || '',
    geminiApiKey: process.env.GEMINI_API_KEY || '',
    geminiModel: process.env.GEMINI_MODEL || 'gemini-1.5-flash',
    elevenLabsApiKey: process.env.ELEVENLABS_API_KEY || '',
    smsGatewayProvider: process.env.SMS_GATEWAY_PROVIDER || 'mock',
  }
};
