# NIRBHAYA — Backend Ecosystem

**NIRBHAYA** is a women-centric community, mobility, and personal safety ecosystem built with TypeScript, Firebase, and Google Cloud Platform.

---

## Architecture Overview

```
                      +---------------------------------------+
                      |       Mobile / Web Client App         |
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
|  Firestore  |            | Firebase  | | FCM | | Cloud |             | Google Maps |
|  (Database) |            |  Storage  | |Push | | Tasks |             |  & Gemini   |
+-------------+            +-----------+ +-----+ +-------+             +-------------+
```

---

## Technology Stack

- **Runtime**: Node.js v20+ / TypeScript 5+
- **Framework**: Express.js with Cloud Functions Gen 2 (`asia-south1` Mumbai region)
- **Database**: Cloud Firestore (NoSQL, realtime listeners, composite indexes)
- **Authentication**: Firebase Authentication (Email, Google OAuth, Phone OTP)
- **Storage**: Cloud Storage for Firebase (isolated vaults, media, evidence)
- **Notifications**: Firebase Cloud Messaging (FCM)
- **Security**: Firebase App Check, Firestore Security Rules, Storage Security Rules, Helmet, Rate Limiting
- **Intelligence**: Google Gemini (Vertex AI), Google Maps Platform, ElevenLabs (optional)
- **Testing**: Jest, Supertest, ts-jest

---

## Directory Structure

```
nirbhaya-backend/
├── docs/
│   ├── API_DOCUMENTATION.md           # Complete REST API reference
│   ├── FRONTEND_INTEGRATION_GUIDE.md  # Client guide for mobile team
│   ├── FIRESTORE_SCHEMA.md            # Firestore schema & security matrix
│   ├── openapi.json                   # OpenAPI 3.1 Specification
│   └── nirbhaya_postman_collection.json # Ready-to-run Postman collection
├── src/
│   ├── config/                        # Environment & Firebase Admin initialization
│   ├── middleware/                    # Auth, App Check, Rate Limiter, Error Handling
│   ├── modules/                       # Feature modules (Auth, Contacts, Community, etc.)
│   ├── services/                      # AI, Maps, Notifications, Reports services
│   ├── types/                         # TypeScript interfaces and Firestore schema types
│   ├── utils/                         # Logger, Errors, Response formatters
│   ├── validators/                    # Zod validation schemas
│   ├── app.ts                         # Express app pipeline
│   └── index.ts                       # Cloud Functions Gen 2 export & standalone runner
├── tests/                             # Unit & integration test suites (Phases 1 - 6)
├── firestore.rules                    # Production Firestore security rules
├── storage.rules                      # Production Storage security rules
├── firestore.indexes.json             # Firestore composite indexes
├── package.json
├── tsconfig.json
└── README.md
```

---

## Getting Started

### 1. Prerequisites
- Node.js >= 20.0.0
- npm >= 10.0.0
- Firebase CLI (`npm install -g firebase-tools`)

### 2. Environment Setup
Copy the environment template:
```bash
cp .env.example .env
```
Fill in the credentials in `.env` (or link to Google Secret Manager in production).

### 3. Installation
```bash
npm install
```

### 4. Running Tests
Execute the comprehensive test suite (43+ passing tests across all modules):
```bash
npm test
```

### 5. Building TypeScript
```bash
npm run build
```

### 6. Local Development Server
To run standalone:
```bash
npm start
```
To run with Firebase Emulator Suite:
```bash
npm run serve
```

---

## Firebase Deployment Commands

### Deploy Security Rules and Indexes
```bash
firebase deploy --only firestore:rules,storage:rules,firestore:indexes
```

### Deploy Cloud Functions Gen 2
```bash
firebase deploy --only functions
```

### Full Deployment
```bash
firebase deploy
```

---

## Security & Privacy Invariants

1. **Deterministic Emergency Dispatch**: Dispatches are strictly rule-based and idempotent. Never delegated to an AI model.
2. **Authentic Police Integration**: Alerts never claim police dispatch unless a verified live government dispatch receipt is received.
3. **Private Evidence Isolation**: Private incident notes and audio recordings are stored in a strictly user-isolated vault.
4. **Institutional Privacy**: The Civic Dashboard only aggregates civic infrastructure issues (lighting, footpaths). User journeys, real-time tracking, and emergency SOS alerts are permanently inaccessible to civic authorities.
5. **Location Sharing Revocation**: Ending a safety journey immediately revokes live sharing tokens.
