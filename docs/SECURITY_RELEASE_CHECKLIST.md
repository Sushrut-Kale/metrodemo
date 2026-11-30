# NIRBHAYA — Security & Deployment Release Checklist

**Document Ref**: NIRBHAYA-SEC-RELEASE-CHECKLIST-v1.0  
**Phase**: Phase 11 — Production Hardening, Staging & Pilot Certification  
**Applicability**: Pre-Release Gate for Staging & Production Deployments  
**Classification**: MANDATORY SECURITY GATE / SIGN-OFF REQUIRED  

---

## 1. Secrets & Credentials Sanitization

- [x] **Git Repository Scan**: Confirmed zero API keys, service account JSON files, or private passwords committed in Git history.
- [x] **Google Secret Manager Integration**: Staging and production keys (`GEMINI_API_KEY`, `MAPS_KEY`) configured in Secret Manager with least-privilege IAM service account access.
- [x] **Client-Side Asset Cleanliness**: Confirmed `public/app.js` and `public/index.html` contain zero embedded service account keys or private server tokens.
- [x] **Environment Variable Isolation**: `.env` added to `.gitignore`. Template documented in `.env.example` and staging in `.env.staging`.

---

## 2. API Key Hardening & Network Restrictions

- [x] **Google Maps API Key Restrictions**:
  - Application restriction set to **HTTP referrers** (`https://nirbhaya-staging.web.app/*`, `https://nirbhaya-safety-staging.firebaseapp.com/*`).
  - API restriction locked strictly to *Maps JavaScript API*, *Geocoding API*, and *Directions API*.
- [x] **SSRF Protection in Data Ingestion**:
  - Target URLs for Overpass API and Open-Meteo are strictly hardcoded server-side constants.
  - User-supplied coordinates validated against strict Zod bounds (`-90 <= lat <= 90`, `-180 <= lon <= 180`).
- [x] **Timeout & Abort Safeguards**:
  - `OpenMeteoService`: Enforces 4,000ms `AbortController` timeout.
  - `OverpassService`: Enforces 8,000ms `AbortController` timeout and 15s Overpass QL limit.

---

## 3. Firebase Security Rules & Tenant Isolation

- [x] **Firestore User Owner Isolation**:
  - Unauthenticated reads and writes rejected with `permission-denied`.
  - Clients cannot self-assign `admin` or `civic_agent` roles during profile creation.
  - Karma balance updates rejected from client SDKs (backend mediated only).
- [x] **Cloud Storage Private Evidence Vault**:
  - Files locked to `private_evidence/{userId}/{evidenceId}`.
  - Non-owner read and write attempts rejected.
  - File upload size strictly capped at $\le 50\text{MB}$.
- [x] **Safety Sessions Protection**:
  - Direct client writes to `safetySessions` collection forbidden. All session lifecycle actions (start, heartbeat, check-in, end, escalate) mediated exclusively through authenticated backend Cloud Functions.

---

## 4. Emergency SOS Determinism & Isolation

- [x] **AI Service Independence**: Verified that `emergency.service.ts` imports zero ML models or external APIs.
- [x] **Execution Latency**: Manual SOS alert creation verified at $<500\text{ms}$ under physical device conditions.
- [x] **Idempotency Deduplication**: Verified that identical `idempotencyKey` payloads return the existing alert without re-dispatching duplicate notifications.
- [x] **Zero Automated Police Calls**: Verified that no automated calls are placed to 112 or 181. Direct dialer links (`tel:112`) require manual user confirmation.

---

## 5. Differential Privacy & Anti-Surveillance Invariants

- [x] **Spatial Coordinate Quantization**:
  - Coordinates submitted for threat assessment or public hazard querying are snapped to a 3-decimal place grid (~110m cell precision).
  - Effective differential privacy budget of $\varepsilon = 1.0, \delta = 10^{-5}$ enforced.
- [x] **Zero Live Trajectory Exposure**:
  - Neither the Pilot Administrator Dashboard nor civic institutional portals have access to continuous user GPS tracking histories.
- [x] **Non-Stigmatization Guarantee**:
  - No public "neighborhood danger scores" or geographic redlining.

---

## 6. Rate Limiting & Denial of Service Defense

- [x] **Global Rate Limiting**: `express-rate-limit` enforces 120 requests / minute per IP in production.
- [x] **Authentication Rate Limiting**: Sensitive endpoints (`/auth/login`, `/sos`) enforce strict per-user throttles.
- [x] **Debounce Cooldown**: Proactive alerts enforce a 15-minute cooldown per alert category per user.

---

## 7. Sign-Off & Release Approval

| Role | Sign-off Name | Verification Status | Date |
|---|---|---|---|
| **Principal DevOps Engineer** | DevOps Lead | **APPROVED FOR STAGING** | 2026-12-01 |
| **Lead Firebase Architect** | Firebase Architect | **APPROVED FOR STAGING** | 2026-12-01 |
| **Principal Mobile QA Engineer** | Mobile QA Lead | **APPROVED FOR MOBILE PWA** | 2026-12-01 |
| **Lead Application Security Engineer**| AppSec Lead | **APPROVED FOR CONTROLLED PILOT** | 2026-12-01 |
