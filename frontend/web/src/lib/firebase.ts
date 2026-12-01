import { initializeApp, getApps } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';

const useEmulators = import.meta.env.VITE_FIREBASE_USE_EMULATORS !== 'false';
const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID || 'demo-nirbhaya';
const apiKey = import.meta.env.VITE_FIREBASE_API_KEY || 'demo-nirbhaya-emulator-key';
const authDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || `${projectId}.firebaseapp.com`;

const firebaseApp =
  getApps()[0] ??
  initializeApp({
    apiKey,
    authDomain,
    projectId,
  });

export const firebaseAuth = getAuth(firebaseApp);

let emulatorConnected = false;
if (useEmulators && !emulatorConnected) {
  const host = import.meta.env.VITE_FIREBASE_AUTH_EMULATOR_URL || 'http://127.0.0.1:9099';
  try {
    connectAuthEmulator(firebaseAuth, host, { disableWarnings: true });
    emulatorConnected = true;
  } catch {
    // Already connected on HMR reload
  }
}

export const isFirebaseEmulatorMode = useEmulators;
export const DEMO_USERS = {
  commuter: {
    email: 'aarohi@nirbhaya.local',
    password: 'NirbhayaDemo!2026',
    label: 'Aarohi Deshmukh · Pune Commuter',
    role: 'Consumer member',
  },
  civic: {
    email: 'kiran.civic@nirbhaya.local',
    password: 'NirbhayaCivic!2026',
    label: 'Kiran Joshi · West Ward Officer & Admin',
    role: 'Institutional steward',
  },
} as const;
