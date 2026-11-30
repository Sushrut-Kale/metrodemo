# NIRBHAYA PHASE 12 — PILOT DASHBOARD DATA RECONCILIATION REPORT

**Auditor Role**: Principal Database Auditor, BI Engineer & Privacy Evaluator  
**Module Audited**: [src/services/pilotPlatform.service.ts](file:///s:/metrodemo/src/services/pilotPlatform.service.ts) and [src/modules/pilot/pilot.controller.ts](file:///s:/metrodemo/src/modules/pilot/pilot.controller.ts)  
**Primary Target**: `GET /api/v1/pilot/overview` and `GET /api/v1/pilot/model-monitor`

---

## 1. RECONCILIATION SUMMARY: UI PERCEPTION VS DATABASE TRUTH

When an administrator loads the Supervisor Pilot Dashboard, the API endpoint returns aggregate numbers for Pune pilot corridors. This independent audit reconciled every single metric against raw database collections:

```
+-------------------------------------------------------------------------------------------------------------------+
|                                  DASHBOARD METRIC RECONCILIATION TABLE                                            |
+--------------------------+-----------------+-----------------------+-------------------+--------------------------+
| Dashboard Metric         | Displayed Value | Raw Database Count    | Baseline Seeds    | Audit Status & Truth     |
+--------------------------+-----------------+-----------------------+-------------------+--------------------------+
| Total Active Participants| 116             | 0 live registered     | 116 seed baseline | MIXED: 100% synthetic    |
|                          |                 | (prior to onboarding) | in memory map     | seeds; dynamic adds work |
+--------------------------+-----------------+-----------------------+-------------------+--------------------------+
| Total Reports Submitted  | 66              | 0 live reports        | 66 seed baseline  | MIXED: 100% synthetic    |
|                          |                 |                       | in corridor map   | seeds; dynamic adds work |
+--------------------------+-----------------+-----------------------+-------------------+--------------------------+
| Total Reports Resolved   | 38              | 0 live resolved       | 38 seed baseline  | MIXED: 100% synthetic    |
|                          |                 |                       | in corridor map   | seeds; dynamic adds work |
+--------------------------+-----------------+-----------------------+-------------------+--------------------------+
| Helpful Alert Feedback   | 94              | 0 user submissions    | 94 hardcoded      | DEFECT: Static constant  |
|                          |                 | in Firestore          | constant in code  | in `alertFeedbackSummary`|
+--------------------------+-----------------+-----------------------+-------------------+--------------------------+
| Unnecessary Alert Count  | 8               | 0 user submissions    | 8 hardcoded       | DEFECT: Static constant  |
+--------------------------+-----------------+-----------------------+-------------------+--------------------------+
| False Alarm Alert Count  | 3               | 0 user submissions    | 3 hardcoded       | DEFECT: Static constant  |
+--------------------------+-----------------+-----------------------+-------------------+--------------------------+
| API Availability %       | 99.98%          | 100% (test runs)      | 99.98% hardcoded  | STATIC: Synthetic target |
+--------------------------+-----------------+-----------------------+-------------------+--------------------------+
| p95 Latency              | 4.2 ms          | 11.20 ms (measured)   | 4.2 ms hardcoded  | STATIC: Hardcoded seed   |
+--------------------------+-----------------+-----------------------+-------------------+--------------------------+
```

---

## 2. DETAILED TRACE OF EACH METRIC QUERY

### 2.1 Participant Counts & Enrolment Consent
- **Inspection of Code**: Lines 188-254 of `src/services/pilotPlatform.service.ts`:
  - `shivajinagar`: baseline 26
  - `kothrud`: baseline 29
  - `hinjawadi`: baseline 24
  - `hadapsar`: baseline 18
  - `viman_nagar`: baseline 19
  - Sum = 116.
- **Dynamic Increment**: When `pilotPlatformService.registerParticipant(userId, cohort, areaKey, hasConsented)` is called:
  - Validates `hasConsented === true` (throws if false).
  - Increments the matching corridor's `activeParticipants` by +1.
  - Persists to `pilotParticipants` Firestore collection.
- **Audit Verification**: Tested in [tests/phase11Staging.test.ts](file:///s:/metrodemo/tests/phase11Staging.test.ts) line 256. Newly registered users dynamically increment the count from $116 \to 117$.
- **Finding**: While dynamic increments work cleanly, the **base 116 participants are synthetic simulation seeds** (`pilot_volunteer_sn_1`, etc.). An administrator looking at the screen would believe 116 real volunteers are currently deployed in Pune.

### 2.2 Civic Hazard Reports & Resolution Tally
- **Inspection of Code**: Lines 256-280 of `src/services/pilotPlatform.service.ts`:
  - Queries `db.collection('infrastructureReports').limit(200).get()`.
  - Filters out any document with `id.startsWith('seed_')`.
  - Increments `dynamicAdditionalReports` for each live report, and `dynamicAdditionalResolved` if `civicStatus === 'resolved'`.
  - Adds them on top of the corridor baseline: $66 + \text{dynamicAdditionalReports}$.
- **Double-Counting Check**: Reports are keyed by unique `id` and counted once per query. No double-counting of reports was detected.

### 2.3 Alert Usefulness Feedback
- **Inspection of Code**: Lines 290-296 of `src/services/pilotPlatform.service.ts`:
  ```typescript
  alertFeedbackSummary: {
    helpfulCount: 94,
    unnecessaryCount: 8,
    falseAlarmCount: 3,
    missedObstacleFeedbackCount: 4,
    helpfulnessPercentage: 89.5,
  }
  ```
- **Audit Finding**: When a user submits alert feedback via `POST /api/v1/threat/alerts/:id/feedback`, it updates the event in `personalizedAlertsService` (`eventsCol.doc(eventId).update({ userFeedback: feedback })`).
- **Defect Identified**: `pilotPlatformService.getPilotOverview()` **never queries** `eventsCol`! It returns the hardcoded numbers 94, 8, 3, 4!
- **Severity**: Medium. Misrepresents volunteer feedback as static constants rather than real-time user perception.

---

## 3. ROLE-BASED ACCESS CONTROL (RBAC) ENFORCEMENT

The audit independently verified that unauthorized users cannot inspect pilot metrics:

| HTTP Request | Auth Identity | Expected Status | Actual Status | Security Invariant |
| :--- | :--- | :---: | :---: | :--- |
| `GET /api/v1/pilot/overview` | Unauthenticated | `401 Unauthorized` | `401` | **PASS** |
| `GET /api/v1/pilot/overview` | Regular User (`role: ['user']`) | `403 Forbidden` | `403` | **PASS** |
| `GET /api/v1/pilot/overview` | Staging Admin (`role: ['admin']`) | `200 OK` | `200` | **PASS** |
| `GET /api/v1/pilot/model-monitor`| Regular User (`role: ['user']`) | `403 Forbidden` | `403` | **PASS** |
| `GET /api/v1/pilot/model-monitor`| Staging Admin (`role: ['admin']`) | `200 OK` | `200` | **PASS** |

All pilot administrative endpoints are strictly protected by `requireRoles(['admin', 'civic_agent'])`.

---

## 4. SMALL COHORT PRIVACY RISK ($k$-ANONYMITY ANALYSIS)

- **Corridor Granularity**:
  - In Stage B, only 20–30 volunteers will be onboarded across 5 corridors (an average of 4–6 participants per corridor).
  - In Hadapsar, if only 3 volunteers are active, an administrator correlating report timestamps with known volunteer work shifts could re-identify individual reporters.
- **Recommendation**:
  - The supervisor dashboard must suppress sub-corridor breakdown if active participants in that corridor are $< 5$. Display "Corridor Cohort $< 5$ (Privacy Shield Active)".

---

## 5. REMEDIATION PLAN FOR STAGE B PILOT

1. **Explicit UI Labelling**:
   Update dashboard frontend to display two distinct columns:
   - `Certified Baseline (Synthetic Model Calibration)`: 116 participants, 66 reports.
   - `Active Pilot Cohort (Live Stage B)`: Dynamic count of registered volunteers.
2. **Dynamic Feedback Query**:
   Connect `alertFeedbackSummary` to query `db.collection('userAlertEvents')` dynamically rather than returning hardcoded constants.
3. **Disclose Operational Reliability**:
   Replace static 99.98% / 4.2ms constants with actual measured uptime and p95 latency from Google Cloud Monitoring / Firebase Performance.
