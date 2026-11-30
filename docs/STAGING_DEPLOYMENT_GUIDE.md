# NIRBHAYA — Staging Deployment Guide & Infrastructure Runbook

**Document Ref**: NIRBHAYA-OPS-STAGING-GUIDE-v1.0  
**Target Environment**: Google Cloud Platform / Firebase Staging (`nirbhaya-safety-staging`)  
**Target Region**: `asia-south1` (Mumbai, India)  
**Security Level**: CONFIDENTIAL / DEVOPS ONLY  

---

## 1. Prerequisites & Tooling Requirements

Ensure the following CLIs and runtimes are installed on the staging bastion host:
- **Node.js**: `v20.x` or `v22.x` (LTS)
- **TypeScript**: `5.7.x`
- **Firebase CLI**: `firebase-tools >= 13.0.0` (`npm install -g firebase-tools`)
- **Google Cloud SDK**: `gcloud >= 480.0.0`
- **Authentication**: `firebase login` and `gcloud auth application-default login`

---

## 2. Firebase & Google Cloud Staging Project Setup

### 2.1 Project Creation & Selection
```bash
# 1. Set the active GCP project
gcloud config set project nirbhaya-safety-staging

# 2. Link the Firebase CLI to staging
firebase use staging
```

### 2.2 Enabling Required Google Cloud APIs
Run the following script to enable all necessary APIs in `nirbhaya-safety-staging`:
```bash
gcloud services enable \
  cloudfunctions.googleapis.com \
  firestore.googleapis.com \
  storage.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com \
  secretmanager.googleapis.com \
  identitytoolkit.googleapis.com \
  firebaseappcheck.googleapis.com \
  generativelanguage.googleapis.com \
  geocoding-backend.googleapis.com \
  directions-backend.googleapis.com
```

---

## 3. Secret Manager Configuration

Private keys, API secrets, and sensitive tokens must NEVER be stored in git repositories or plain `.env` files. They are managed through Google Cloud Secret Manager:

```bash
# 1. Create Gemini API Staging Key Secret
gcloud secrets create NIRBHAYA_GEMINI_API_KEY --replication-policy="automatic"
echo -n "YOUR_STAGING_GEMINI_API_KEY" | gcloud secrets versions add NIRBHAYA_GEMINI_API_KEY --data-file=-

# 2. Create Google Maps API Staging Key Secret
gcloud secrets create NIRBHAYA_MAPS_API_KEY --replication-policy="automatic"
echo -n "YOUR_STAGING_MAPS_API_KEY" | gcloud secrets versions add NIRBHAYA_MAPS_API_KEY --data-file=-

# 3. Grant Secret Accessor Role to the Cloud Functions Service Account
STAGING_SA="nirbhaya-safety-staging@appspot.gserviceaccount.com"

gcloud secrets add-iam-policy-binding NIRBHAYA_GEMINI_API_KEY \
  --member="serviceAccount:${STAGING_SA}" \
  --role="roles/secretmanager.secretAccessor"

gcloud secrets add-iam-policy-binding NIRBHAYA_MAPS_API_KEY \
  --member="serviceAccount:${STAGING_SA}" \
  --role="roles/secretmanager.secretAccessor"
```

---

## 4. API Key Restrictions (Google Maps Platform)

To prevent API key theft or quota hijacking from client web applications:

1. **HTTP Referrer Restrictions**:
   - In Google Cloud Console > APIs & Services > Credentials > Edit Staging Maps Key.
   - Set Application Restrictions to **HTTP referrers (websites)**.
   - Allowed Referrers:
     - `https://nirbhaya-staging.web.app/*`
     - `https://nirbhaya-safety-staging.firebaseapp.com/*`
     - `http://localhost:8080/*` (For authorized staging test harness only)
2. **API Restrictions**:
   - Restrict key usage exclusively to:
     - Maps JavaScript API
     - Geocoding API
     - Directions API

---

## 5. Security Rules Deployment

Deploy Firestore and Cloud Storage owner-isolation security rules:

```bash
# Deploy Firestore security rules and compound indexes
firebase deploy --only firestore:rules,firestore:indexes

# Deploy Storage security rules
firebase deploy --only storage:rules
```

### Verification Invariants:
- `users`: Unauthenticated reads rejected; clients cannot self-assign `admin` role.
- `privateEvidence`: Non-owners receive strict `403 Forbidden`.
- `safetySessions`: Direct client writes rejected; managed strictly through backend Cloud Functions.

---

## 6. Cloud Functions & Hosting Deployment

Build the TypeScript backend and deploy Cloud Functions Gen 2 and the PWA web client:

```bash
# 1. Compile backend TypeScript cleanly
npm run build

# 2. Deploy Cloud Functions and Hosting simultaneously
firebase deploy --only functions,hosting --project nirbhaya-safety-staging
```

### Deployment Verification Checklist:
- Cloud Functions entry point `api` is active in region `asia-south1`.
- URL is mapped to `https://asia-south1-nirbhaya-safety-staging.cloudfunctions.net/api`.
- Firebase Hosting rewrites `/api/**` traffic seamlessly to the `api` function.
- Web assets (`public/index.html`, `public/manifest.json`, `public/sw.js`) are served over SSL at `https://nirbhaya-staging.web.app`.

---

## 7. Staging Administrator Account Provisioning

Restricted administrator accounts must be provisioned via Firebase Admin SDK or Cloud Console (never via public signup):

```bash
# Provision staging safety lead account
npx ts-node -e "
import { auth, db } from './src/config/firebase';
async function createAdmin() {
  const user = await auth.createUser({
    email: 'admin.staging@nirbhaya.internal',
    password: 'TemporaryStagingPassword2026!',
    displayName: 'DevOps Staging Lead',
  });
  await db.collection('users').doc(user.uid).set({
    userId: user.uid,
    email: user.email,
    roles: ['admin', 'user'],
    accountStatus: 'active',
    verificationStatus: 'verified',
    createdAt: new Date().toISOString()
  });
  console.log('Staging admin created:', user.uid);
}
createAdmin();
"
```

---

## 8. Rollback Protocol

If a staging build fails smoke tests or encounters elevated error rates:
```bash
# Rollback Cloud Functions to previous revision
gcloud functions revisions list --region=asia-south1
gcloud functions deploy api --region=asia-south1 --source=gs://nirbhaya-staging-backup-bucket/previous-revision.zip

# Rollback Firebase Hosting to previous release
firebase hosting:rollback --project nirbhaya-safety-staging
```
