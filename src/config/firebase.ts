import * as admin from 'firebase-admin';
import { env } from './environment';

// Initialize Firebase Admin if not already initialized
if (!admin.apps.length) {
  if (env.USE_FIREBASE_EMULATORS) {
    process.env.FIRESTORE_EMULATOR_HOST = env.FIRESTORE_EMULATOR_HOST;
    process.env.FIREBASE_AUTH_EMULATOR_HOST = env.FIREBASE_AUTH_EMULATOR_HOST;
    process.env.FIREBASE_STORAGE_EMULATOR_HOST = env.FIREBASE_STORAGE_EMULATOR_HOST;
  }

  let credential = admin.credential.applicationDefault();

  if (env.FIREBASE_SERVICE_ACCOUNT_KEY) {
    try {
      const parsedKey = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_KEY);
      credential = admin.credential.cert(parsedKey);
    } catch {
      console.warn('Failed to parse FIREBASE_SERVICE_ACCOUNT_KEY JSON. Falling back to applicationDefault()');
    }
  }

  admin.initializeApp({
    credential,
    projectId: env.FIREBASE_PROJECT_ID,
    storageBucket: env.FIREBASE_STORAGE_BUCKET,
  });
}

export const firebaseAdmin = admin;
export const db = admin.firestore();
export const auth = admin.auth();
export const storage = admin.storage();
export const messaging = admin.messaging();
export const appCheck = admin.appCheck();

// Configure Firestore settings
try {
  db.settings({
    ignoreUndefinedProperties: true,
  });
} catch {
  // Settings already applied
}
