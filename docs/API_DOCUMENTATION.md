# NIRBHAYA — REST API Contract (v1)

Base URL:
- Local Development: `http://localhost:8080/api/v1`
- Cloud Functions Gen 2: `https://asia-south1-nirbhaya-safety-prod.cloudfunctions.net/api/api/v1`

---

## 1. Global Request & Response Specifications

### 1.1 Headers
| Header | Type | Required | Description |
|---|---|---|---|
| `Authorization` | `string` | Yes | `Bearer <Firebase_ID_Token>` |
| `Content-Type` | `string` | Yes | `application/json` |
| `X-Firebase-AppCheck` | `string` | Optional | Firebase App Check token (enforced in prod) |

### 1.2 Standard Success Response
```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": { ... },
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "hasMore": true
  },
  "timestamp": "2026-11-30T17:15:00.000Z"
}
```

### 1.3 Standard Error Response
```json
{
  "success": false,
  "error": {
    "code": "BAD_REQUEST",
    "message": "Invalid request parameters",
    "details": null
  },
  "timestamp": "2026-11-30T17:15:00.000Z"
}
```

---

## 2. API Endpoints Catalog

### MODULE A: Authentication & User Management
- `POST /users/profile`: Create user profile document tied to Auth UID.
- `GET /users/me`: Fetch authenticated user profile.
- `PATCH /users/me`: Update profile fields, preferred language, or notifications.
- `DELETE /users/me`: Soft delete account and disable Auth tokens.
- `POST /users/block`: Block a user by target ID.
- `POST /users/report`: Submit moderation report against a user.

### MODULE B: Community & Social Networking
- `POST /communities`: Create a moderated community.
- `GET /communities`: List or search communities with pagination.
- `POST /communities/:id/join`: Join a community.
- `POST /posts`: Create public or anonymous community post.
- `GET /posts`: List posts sorted by newest or top score.
- `GET /posts/:id`: Get post details (anonymized for regular users).
- `POST /posts/:id/comments`: Add comment or nested reply.
- `GET /posts/:id/comments`: Get all comments for a post.
- `POST /posts/:id/vote`: Upvote/downvote (+1 / -1) with karma adjustment.
- `POST /events`: Create local meetup/event.
- `POST /events/:id/register`: Register for event.

### MODULE C: Trusted Contacts & Privacy Management
- `POST /contacts`: Add emergency contact with recipient permissions.
- `GET /contacts`: List all trusted contacts.
- `DELETE /contacts/:id`: Remove emergency contact.
- `POST /circles`: Create trusted circle (Family, Hostel, Commute).
- `GET /circles`: List user circles.
- `PATCH /privacy/preferences`: Update privacy preset (`friends_first`, `private_outing`, `family_emergency_only`, etc.).

### MODULE D & E: Safety Sessions & Emergency SOS Engine
- `POST /safety/sessions`: Start journey session with deadline and active circles.
- `POST /safety/sessions/:id/heartbeat`: Ingest GPS heartbeat and battery status.
- `POST /safety/sessions/:id/checkin`: Check-in safely or extend journey duration.
- `POST /safety/sessions/:id/shutdown`: Record expected device shutdown (prevents false panic escalation).
- `POST /safety/sessions/:id/end`: Conclude journey and revoke sharing token.
- `POST /safety/escalate`: Durable scheduled escalation evaluation (Cloud Tasks / Cloud Scheduler trigger).
- `POST /sos`: Dispatch deterministic Emergency SOS alert with deduplication.
- `GET /sos/:id`: Retrieve SOS alert status and contact delivery logs.
- `POST /sos/:id/acknowledge`: Contact acknowledges receiving the alert.
- `POST /sos/:id/cancel`: Cancel active SOS alert and broadcast 'All Clear' advisory.

### MODULE F & G: Maps, Routes & Assistance Directory
- `GET /maps/nearby`: Find nearby verified police, hospitals, Sakhi centres, and emergency helplines.
- `GET /maps/routes`: Compare alternative routes with community observation overlays.
- `GET /maps/assistance-points`: Search verified assistance points directory.

### MODULE H: Multilingual AI Services
- `POST /ai/translate`: Translate text between English, Hindi, and Marathi.
- `POST /ai/moderate`: Toxicity, harassment, and personal contact leak check.
- `POST /ai/structure-report`: Extract structured civic report from raw narrative.
- `POST /ai/transcribe`: Audio note transcription.

### MODULE I & J: Infrastructure Reports, Evidence & Civic Dashboard
- `POST /reports`: Submit infrastructure hazard report (lighting, footpath, harassment hotspot).
- `GET /reports`: List public infrastructure reports.
- `POST /reports/:id/verify`: Community verification (confirm or dispute report).
- `POST /evidence`: Upload encrypted private evidence to isolated vault.
- `GET /evidence`: List caller's private evidence records.
- `GET /evidence/:id`: Get private evidence with short-lived signed URL.
- `DELETE /evidence/:id`: Delete private evidence permanently.
- `GET /civic/dashboard`: Aggregated civic metrics (isolated from user private data).
- `POST /civic/cases`: Open municipal/police resolution case (Requires `civic_agent` role).
- `PATCH /civic/cases/:id`: Update resolution status and attach corrective evidence.
- `GET /notifications`: List user notifications.
- `PATCH /notifications/:id/read`: Mark notification as read.

### MODULE K: AI Threat Intelligence, Dataset Ingestion & Personal Safety Alert Engine
- `POST /threat/assess`: Generate explainable real-time threat assessment (`GREEN`, `AMBER`, `ORANGE`, `RED`, `UNKNOWN`) for a location or route corridor with coverage gating and factor breakdown.
- `GET /threat/nearby`: Retrieve nearby community hazard reports and OpenStreetMap assistance amenities within radius.
- `POST /threat/routes`: Evaluate and rank candidate route corridors based on assistance facility density, lighting, and hazard reports without ever declaring any route 100% safe.
- `GET /threat/alerts`: Localized proactive safety alerts (hazard proximity, dark stretch, check-in reminder, low assistance) in English (`en`), Hindi (`hi`), and Marathi (`mr`).
- `POST /threat/feedback`: Record authenticated user perceptual feedback (`felt_safe`, `normal`, `cautious`, `felt_threatened`) and incident outcomes for model calibration.
- `GET /threat/model-info`: Public AI Model Card specifications, active sub-models (A, B, C, D, E), ethical safeguards, and non-guarantee disclaimer.
- `GET /threat/benchmark-summary`: Standardized evaluation benchmark comparing Rule-Based Baseline, Calibrated Logistic Regression, Gemini Classifier, and NIRBHAYA Threat Fusion Engine.
- `POST /threat/ingest`: Admin-protected pipeline to ingest NCRB crime statistics, OSM amenities, NIRBHAYA community hazard reports, and environmental telemetry.
- `GET /threat/quarantine`: Admin-protected endpoint to audit malformed quarantined records and diagnostic parsing failure reasons.
- `GET /threat/ingestion-logs`: Admin-protected endpoint to view dataset ingestion history, throughput, and error counts.
