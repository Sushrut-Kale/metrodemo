# NIRBHAYA PHASE 12 — PRIVACY AND LOCATION HANDLING AUDIT

**Auditor Role**: Principal Privacy Engineer & Application Security Architect  
**Audit Scope**: Coordinate ingestion, storage, spatial discretization, differential privacy claims, trajectory tracking prevention, and logging exposure across NIRBHAYA.

---

## 1. FORMAL DIFFERENTIAL PRIVACY VS SPATIAL AGGREGATION: MATHEMATICAL RECONCILIATION

### 1.1 The Previous Claim
Phase 10 and Phase 11 documentation stated that NIRBHAYA implements "Certified Differential Privacy with privacy budget $\varepsilon = 1.0$ using Laplace perturbation".

### 1.2 Mathematical & Codebase Reality
An exhaustive inspection of [src/utils/geospatial.ts](file:///s:/metrodemo/src/utils/geospatial.ts), [src/services/datasetIngestion.service.ts](file:///s:/metrodemo/src/services/datasetIngestion.service.ts), and [src/services/threatFusion.service.ts](file:///s:/metrodemo/src/services/threatFusion.service.ts) reveals:

1. **The Actual Implementation**:
   ```typescript
   export function quantizeCoordinates(
     lat: number,
     lon: number,
     precision: number = 3
   ): { lat: number; lon: number } {
     const factor = Math.pow(10, precision);
     return {
       lat: Math.round(lat * factor) / factor,
       lon: Math.round(lon * factor) / factor,
     };
   }
   ```
2. **Missing Differential Privacy Mechanics**:
   - **No Laplace Mechanism**: There is no function sampling from the Laplace distribution $\text{Laplace}\left(0, \frac{\Delta f}{\varepsilon}\right)$ anywhere in runtime.
   - **No Privacy Budget Composition**: There is no $(\varepsilon, \delta)$ privacy loss tracking or cumulative query accounting across sequential requests. An adversary issuing multiple queries at arbitrary query boundaries is not bounded by an active composition theorem (e.g. Advanced Composition or Renyi Differential Privacy).
   - **Discretization Only**: The 3-decimal rounding rounds coordinates to a spatial grid of approximately $110\text{ m} \times 110\text{ m}$.

### 1.3 Audit Mandate
In strict accordance with audit guidelines:
> **MANDATE**: NIRBHAYA must **NOT** claim formal or certified Differential Privacy. The mechanism must be accurately documented and disclosed as **Deterministic Spatial Discretization (110m Grid Snapping)**.

---

## 2. INVENTORY OF COORDINATE-HANDLING COMPONENTS

The audit inspected all endpoints, database collections, and logging pipelines handling spatial data:

```
+-------------------------------------------------------------------------------------------------------------+
|                                  SPATIAL DATA INVENTORY & ACCESS AUDIT                                      |
+--------------------------+-----------------------+---------------------+-------------------+----------------+
| Component / Collection   | Coordinate Resolution | Authorized Readers  | Retention Period  | Logging Leakage|
+--------------------------+-----------------------+---------------------+-------------------+----------------+
| safetySessions           | Raw GPS (GeoPoint)    | Owner, Authorized   | Journey duration  | None (Masked)  |
| (Active Journeys)        | (lat, lon, accuracy)  | Contacts, Moderator | + 30 days         |                |
+--------------------------+-----------------------+---------------------+-------------------+----------------+
| safetyHeartbeats         | Raw GPS               | Owner, Moderator    | 7 days            | None (Masked)  |
| (GPS pings)              | (lat, lon, accuracy)  |                     |                   |                |
+--------------------------+-----------------------+---------------------+-------------------+----------------+
| emergencyAlerts          | Raw GPS snapshot      | Owner, Authorized   | 90 days /         | Masked in      |
| (SOS Alerts)             | at trigger moment     | Contacts, Moderator | Incident archive  | correlation log|
+--------------------------+-----------------------+---------------------+-------------------+----------------+
| infrastructureReports    | Raw GPS of hazard     | Authenticated Users | Indefinite        | Snapped to     |
| (Civic Reports)          | (lat, lon of pothole) | Civic Agents, Admin | (Civic lifecycle) | report ID      |
+--------------------------+-----------------------+---------------------+-------------------+----------------+
| pilotOverview            | Corridor-level        | Administrators &    | Aggregated        | Zero           |
| (Supervisor Dashboard)   | aggregates only       | Civic Authorities   | snapshots only    | coordinates    |
+--------------------------+-----------------------+---------------------+-------------------+----------------+
| BigQuery Stream          | Snapped 3-decimal     | Data Engineering    | 365 days          | Anonymized     |
| (Anonymized Telemetry)   | (~110m) grid          | (Restricted IAM)    |                   | alertId only   |
+--------------------------+-----------------------+---------------------+-------------------+----------------+
```

---

## 3. ACCESS CONTROL & TRAJECTORY PROTECTION

### 3.1 Prohibition of Live User Tracking by Administrators
- **Inspection**: Evaluated whether an administrator or civic supervisor can track real-time user movement or display live user breadcrumbs on the pilot dashboard.
- **Verification**:
  - The pilot supervision controller ([src/modules/pilot/pilot.controller.ts](file:///s:/metrodemo/src/modules/pilot/pilot.controller.ts)) exposes only:
    - `GET /api/v1/pilot/areas`: Static corridor bounding boxes.
    - `GET /api/v1/pilot/overview`: Aggregate counts of participants, reports, and resolution rates.
    - `GET /api/v1/pilot/model-monitor`: 3-tier disaggregated ML metrics.
  - **Zero endpoints exist** that stream, query, or display active participant coordinates to administrators.
  - [firestore.rules](file:///s:/metrodemo/firestore.rules) blocks client querying of other users' `safetySessions` and `safetyHeartbeats`.

### 3.2 Moderator Role Exposure Finding
- **Finding in Firestore Rules**:
  - In `firestore.rules` (lines 130-133, 140-142), users with `role: "moderator"` are granted read access to `safetySessions`, `locationUpdates`, and `emergencyAlerts`.
- **Privacy Assessment**:
  - Community moderators (volunteer forum moderators) should **NOT** have permission to read raw user safety sessions or location updates!
  - Only dedicated emergency coordinators or civic dispatchers should have elevated access during active red SOS alerts.
- **Required Remediation**: Remove `isModerator()` from `safetySessions` and `locationUpdates` read rules; restrict solely to `resource.data.userId == request.auth.uid || request.auth.uid in resource.data.authorizedContactIds`.

---

## 4. LOGGING, CORRELATION IDS & EXPORT LEAKAGE

- **Request Logging Inspection**: Inspected [src/app.ts](file:///s:/metrodemo/src/app.ts) lines 49-60 and [src/utils/logger.ts](file:///s:/metrodemo/src/utils/logger.ts).
  - The request logger records: `METHOD URL STATUS - DURATIONms` and `correlationId`.
  - Request body payloads are **NOT logged by default** in standard access logs, preventing query string or POST body coordinates from leaking into standard stdout.
- **Push Notification Lockscreen Leakage**:
  - Inspected [src/services/notification.service.ts](file:///s:/metrodemo/src/services/notification.service.ts) lines 80-85.
  - Verified that notification body strings sent to APNS/FCM lockscreen preview mask raw coordinates and accuracy meters, directing the recipient to open the authenticated application to view location.

---

## 5. SPARSE POPULATION RE-IDENTIFICATION RISK

- **Pilot Corridor Analysis**:
  - In high-density corridors like Shivajinagar ($N \ge 26$), 3-decimal quantization provides sufficient group blending.
  - In sparse or peripheral pilot corridors (e.g., Hadapsar freight hub or early morning commuter journeys), a single active session in a 110m cell carries a higher re-identification probability if combined with auxiliary civic report timestamps.
- **Recommendation for Stage B/C**:
  - Enforce a minimum $k$-anonymity threshold ($k \ge 5$) before displaying corridor-level activity metrics in real-time. If fewer than 5 active journeys exist in a corridor, display "Activity Sparse / Data Protected".

---

## 6. AUDIT CONCLUSION & ACTION PLAN

| Priority | Finding | Required Remediation | Target Gate |
| :---: | :--- | :--- | :---: |
| **High** | Inaccurate Differential Privacy claim | Update documentation to state "Spatial Discretization (110m grid)" | Immediate |
| **High** | Moderator access in Firestore rules | Remove `isModerator()` from `locationUpdates` & `safetySessions` | Before Stage B |
| **Medium** | Re-identification in sparse areas | Apply $k \ge 5$ thresholding on real-time pilot area summaries | Before Stage C |
| **Low** | Automated TTL expiration | Implement Firestore TTL policy on `safetyHeartbeats` (7 days) | Before Stage C |
