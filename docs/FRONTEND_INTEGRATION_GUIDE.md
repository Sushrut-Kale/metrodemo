# NIRBHAYA — Frontend Integration Guide

This guide is designed for the Frontend Engineer developing the mobile and web client apps for NIRBHAYA.

---

## 1. Firebase Client SDK Setup

### 1.1 Web / React / React Native Initialization
```typescript
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, PhoneAuthProvider, signInWithCredential } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getMessaging, getToken } from 'firebase/messaging';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: "nirbhaya-safety-prod",
  storageBucket: "nirbhaya-safety-prod.appspot.com",
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
```

> [!IMPORTANT]
> The frontend client only requires standard public client configuration (`apiKey`, `appId`, `projectId`). Never place Firebase Admin credentials, Service Account JSONs, Gemini API keys, or SMS Gateway credentials inside the frontend application.

---

## 2. Authentication Flow

```mermaid
sequenceDiagram
  autonumber
  actor User
  participant MobileApp as Mobile App (Frontend)
  participant FirebaseAuth as Firebase Auth SDK
  participant Backend as NIRBHAYA Backend API
  participant Firestore as Cloud Firestore

  User->>MobileApp: Sign In (Google / Phone OTP / Email)
  MobileApp->>FirebaseAuth: Authenticate user
  FirebaseAuth-->>MobileApp: Returns UserCredential & ID Token
  MobileApp->>Backend: GET /api/v1/users/me (Bearer ID_Token)
  alt User Profile Exists
    Backend->>Firestore: Read /users/{uid}
    Firestore-->>Backend: Returns UserProfile
    Backend-->>MobileApp: 200 OK (UserProfile)
  else First Time User (404)
    Backend-->>MobileApp: 404 USER_NOT_FOUND
    MobileApp->>Backend: POST /api/v1/users/profile (fullName, username, etc.)
    Backend->>Firestore: Atomically set /users/{uid} with default privacy preset
    Backend-->>MobileApp: 201 Created (UserProfile)
  end
```

### 2.1 Fetching and Refreshing Bearer Tokens
```typescript
// In your HTTP client (e.g. Axios / fetch wrapper)
import { auth } from './firebaseClient';

export async function getAuthHeaders() {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('User not logged in');
  }

  // getIdToken(true) force refreshes if expired; getIdToken(false) uses cached token
  const idToken = await currentUser.getIdToken();

  return {
    'Authorization': `Bearer ${idToken}`,
    'Content-Type': 'application/json',
    'X-Correlation-ID': crypto.randomUUID(),
  };
}
```

---

## 3. Realtime Firestore Listeners

Certain features like messaging and active safety sessions use Firestore Realtime Listeners for instant client synchronisation.

### 3.1 Listening to Active Safety Session updates
```typescript
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from './firebaseClient';

export function subscribeToSafetySession(sessionId: string, onUpdate: (data: any) => void) {
  const sessionRef = doc(db, 'safetySessions', sessionId);
  return onSnapshot(sessionRef, (snapshot) => {
    if (snapshot.exists()) {
      onUpdate(snapshot.data());
    }
  });
}
```

### 3.2 Reading Direct Messages in Realtime
```typescript
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from './firebaseClient';

export function subscribeToMessages(conversationId: string, onMessages: (msgs: any[]) => void) {
  const q = query(
    collection(db, 'messages'),
    where('conversationId', '==', conversationId),
    orderBy('createdAt', 'asc')
  );

  return onSnapshot(q, (snapshot) => {
    const messages = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    onMessages(messages);
  });
}
```

---

## 4. Handling Error Responses

The backend always responds with structured JSON:
```typescript
interface ApiErrorPayload {
  success: false;
  error: {
    code: string;
    message: string;
    details?: any;
  };
  timestamp: string;
}

// Client error handler example:
try {
  await apiClient.post('/api/v1/users/profile', payload);
} catch (error: any) {
  const apiError: ApiErrorPayload = error.response?.data;
  if (apiError?.error?.code === 'USERNAME_TAKEN') {
    showToast('This username is already taken. Please choose another.');
  } else if (apiError?.error?.code === 'TOKEN_EXPIRED') {
    await auth.currentUser?.getIdToken(true); // force refresh
    // retry request
  } else {
    showToast(apiError?.error?.message || 'Something went wrong');
  }
}
```

---

## 5. Local Development with Firebase Emulators

If testing against the local emulator suite:
```typescript
import { connectAuthEmulator } from 'firebase/auth';
import { connectFirestoreEmulator } from 'firebase/firestore';
import { connectStorageEmulator } from 'firebase/storage';

if (__DEV__) {
  connectAuthEmulator(auth, 'http://10.0.2.2:9099');       // Android emulator host or 127.0.0.1 for web/iOS
  connectFirestoreEmulator(db, '10.0.2.2', 8080);
  connectStorageEmulator(storage, '10.0.2.2', 9199);
}
```
