# NIRBHAYA — Backend Ecosystem

**NIRBHAYA** is a women-centric community, mobility, and personal safety ecosystem built with TypeScript, Firebase, and Google Cloud Platform.

---

## Architecture Overview

```
                      +---------------------------------------+
                      |       Mobile / Web Client App        |
                      |   (Firebase Auth SDK & Realtime)      |
                      +---------------------------------------+
                                          |
                        HTTPS (REST API)  |  Bearer ID Token & App Check
                                          v
                      +---------------------------------------+
                      |   Cloud Functions Gen 2 / Express     |
                      |      (Node.js 20 / TypeScript)        |
                      +---------------------------------------+
                        |        |         |        |       |
      +-----------------+        |         |        |       +-----------------+
      v                          v         v        v                         v
+-------------+            +-----------+ +-----+ +-------+             +-------------+
| Firestore   |            | Firebase  | | FCM | | Cloud |             | Google Maps |
| (Database)  |            |  Storage  | |Push | | Tasks |             |  & Gemini   |
+-------------+            +-----------+ +-----+ +-------+             +-------------+
```

---

## Technology Stack

- **Runtime**: Node.js v20+ / TypeScript 5+
- **Framework**: Express.js with Cloud Functions Gen 2 (`asia-south1` Mumbai region)
- **Database**: Cloud Firestore (NoSQL, realtime listeners, subcollections)
- **Auth**: Firebase Authentication (Email, Google OAuth, Phone OTP)
- **Storage**: Cloud Storage for Firebase (isolated vaults, profile pictures, evidence)
- **Notifications**: Firebase Cloud Messaging (FCM)
- **Security**: Firebase App Check, Firestore Security Rules, Storage Security Rules, Helmet, Rate Limiting
- **Intelligence**: Google Gemini (Vertex AI), Google Maps Platform, ElevenLabs (optional)
- **Testing**: Jest, Supertest, ts-jest

---

## Directory Structure

```
nirbhaya-backend/
├── docs/
│   ├── FIRESTORE_SCHEMA.md          # Complete 28+ collection schemas & indexes
│   ├── API_DOCUMENTATION.md         # Full REST API v1 specification
│   ├── FRONTEND_INTEGRATION_GUIDE.md# Frontend integration and SDK guide
│   └── nirbhaya_postman_collection.json # Ready-to-import Postman collection
├── src/
│   ├── config/
│   │   ├── environment.ts           # Type-safe Zod-validated environment config
│   │   └── firebase.ts              # Firebase Admin SDK & emulator initialisation
│   ├── middleware/
│   │   ├── auth.middleware.ts       # Firebase ID token & App Check verification
│   │   ├── correlationId.ts         # X-Correlation-ID tracing
│   │   ├── error.middleware.ts      # Global API error handler
│   │   └── rateLimiter.ts           # Standard & strict rate limiters
│   ├── modules/
│   │   └── auth/
│   │       ├── auth.controller.ts   # Route controllers
│   │       ├── auth.routes.ts       # Express router definitions
│   │       └── auth.service.ts      # Firestore transaction logic & business rules
│   ├── types/
│   │   ├── api.types.ts             # Express & HTTP contract types
│   │   ├── index.ts                 # Master domain interfaces
│   │   └── user.types.ts            # User profile, privacy & notification types
│   ├── utils/
│   │   ├── errors.ts                # Custom ApiError hierarchy
│   │   ├── logger.ts                # Cloud Logging structured JSON logger
│   │   └── response.ts              # Uniform success & error response helpers
│   ├── validators/
│   │   └── auth.validator.ts        # Zod input schemas
│   ├── app.ts                       # Express application wiring
│   └── index.ts                     # Cloud Functions Gen 2 export & standalone listener
├── tests/
│   ├── mocks/
│   │   └── mockFirestore.ts         # Deterministic in-memory Firestore mock
│   └── auth.test.ts                 # Jest unit & integration test suite
├── firebase.json                    # Firebase emulator & deployment config
├── firestore.rules                  # Firestore database security rules
├── firestore.indexes.json           # Composite database indexes
├── storage.rules                    # Cloud Storage security rules
├── .env.example                     # Environment template
├── package.json
└── tsconfig.json
```

---

## Getting Started

### 1. Prerequisites
- Node.js >= 20.0.0
- npm >= 10.0.0
- Firebase CLI (`npm install -g firebase-tools`)

### 2. Installation
```bash
git clone <repo-url>
cd nirbhaya-backend
npm install
```

### 3. Environment Setup
```bash
cp .env.example .env
```
Populate `.env` with your project configuration.

### 4. Running Tests
```bash
npm test
```
All 10 unit and integration tests execute against the test harness.

### 5. Running with Firebase Emulator Suite
```bash
# Start local emulators (Auth, Firestore, Functions, Storage, Emulator UI on :4000)
npm run serve
```

### 6. Deployment to Google Cloud / Firebase
```bash
# Deploy database & storage security rules
npm run deploy:rules

# Deploy Cloud Functions Gen 2 API
npm run deploy
```
