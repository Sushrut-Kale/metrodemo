# NIRBHAYA PHASE 12 — RELEASE GATE DECISION REPORT

**Auditor Role**: Independent Principal Security Engineer, Firebase/GCP Auditor, Mobile Reliability Engineer, Privacy Engineer, Emergency Systems Tester & AI Safety Evaluator  
**Date of Decision**: December 1, 2026  
**Governing Standard**: Multi-Stage Gating Protocol (Stages A, B, C, and Public Production)

---

## 1. RELEASE GATE DECISION SUMMARY

```
+---------------------------------------------------------------------------------------------------------+
|                                    OPERATIONAL RELEASE GATES                                            |
+------------------------------+--------------------+-----------------------------------------------------+
| Deployment Gate              | Formal Decision    | Key Evidence & Gating Condition                     |
+------------------------------+--------------------+-----------------------------------------------------+
| Stage A: Internal Testing    | PASS               | 500/500 SOS stress requests passed; zero AI         |
| (5–10 authorized staff)      |                    | dependencies; deterministic execution < 15ms;       |
|                              |                    | Safe test mode active (zero 112 calls).             |
+------------------------------+--------------------+-----------------------------------------------------+
| Stage B: Volunteer Pilot     | CONDITIONAL        | Approved ONLY upon executing remediations:          |
| (20–30 consenting volunteers)|                    | 1) Bilingual informed consent modal.                |
|                              |                    | 2) Labeling synthetic baseline on supervisor UI.    |
|                              |                    | 3) Documented manual 48h erasure SOP.               |
|                              |                    | 4) Warning that PWA requires foreground use.        |
+------------------------------+--------------------+-----------------------------------------------------+
| Stage C: Expanded Pilot      | FAIL /             | BLOCKED pending automated 48h physical erasure      |
| (50–100 participants)        | NOT READY          | worker, live cloud GCP staging deployment, and      |
|                              |                    | native mobile application wrapper.                  |
+------------------------------+--------------------+-----------------------------------------------------+
| Public Production Release    | GATED /            | BLOCKED pending successful 90-day pilot completion, |
|                              | NOT APPROVED       | formal institutional police/civic MOUs, and native  |
|                              |                    | foreground service location permissions.            |
+------------------------------+--------------------+-----------------------------------------------------+
```

---

## 2. DETAILED EVIDENCE-BASED GATE EVALUATIONS

---

### GATE 1: STAGE A — INTERNAL TESTING (5–10 TESTERS)

- **Formal Decision**: **PASS**
- **Target Audience**: Authorized internal engineering, QA, and security testing personnel.
- **Supporting Evidence**:
  1. Automated test suite passes 13 suites and 134 tests (100% pass rate).
  2. 500-request simulated SOS stress test passed with zero duplicate records, 100% durable persistence, and p95 latency of $11.20\text{ ms}$.
  3. Strict telephony air-gap verified: zero automated calls placed to 112/181.
  4. Local emulator suite and staging configuration files syntactically complete.
- **Unresolved Risks**:
  - Live GCP project `nirbhaya-safety-staging` is not yet provisioned in the cloud; tests currently run on local emulators and direct in-memory mocks.
- **Required Owner**: DevOps Lead & Staging Environment Owner.
- **Remediation**:
  - Deploy Cloud Functions and Hosting assets to `nirbhaya-safety-staging` using Firebase CLI credentials when cloud provisioning is authorized.
- **Retest Procedure**:
  - Execute authenticated health check against live URL: `curl -I https://staging-api.nirbhaya.internal/api/v1/health`.

---

### GATE 2: STAGE B — CONTROLLED VOLUNTEER PILOT (20–30 VOLUNTEERS)

- **Formal Decision**: **CONDITIONAL PASS**
- **Target Audience**: 20–30 explicitly consenting student and IT commuter volunteers across 5 Pune corridors.
- **Supporting Evidence**:
  1. Registration endpoint strictly enforces explicit research consent (`hasConsented: true`).
  2. Dynamic corridor tally correctly increments when new volunteers enroll.
  3. PWA responsive mobile client tested on Android 13/14 and iOS 16/17 with 14 functional screens.
  4. Shared-IP rate limiting hazard fixed: authenticated calls now key by `user.uid`.
- **Unresolved Risks**:
  1. Supervisor dashboard presents 116 baseline participants and 66 reports without clear visual distinction between synthetic baseline seeds and living volunteers.
  2. Account deletion endpoint is currently a soft-delete; no automated background purge of evidence files or GPS heartbeats.
  3. iOS Safari WebKit suspends all JS timers and location tracking within 30 seconds of screen lock.
- **Required Owner**: Privacy Officer, Operations Lead, and Mobile Lead.
- **Mandatory Remediations Before Onboarding Volunteer #1**:
  1. *UI Transparency*: Add a badge to supervisor dashboard: `"Baseline Simulation Seeds: 116. Active Volunteer Cohort: N"`.
  2. *Volunteer Education*: Onboarding briefing must explicitly state: *"Keep NIRBHAYA in the foreground with screen active during night journeys."*
  3. *Interim Erasure SOP*: Establish manual administrative purge procedure ([docs/CONSENT_AND_ERASURE_VERIFICATION.md](file:///s:/metrodemo/docs/CONSENT_AND_ERASURE_VERIFICATION.md)) guaranteeing physical data destruction within 48 hours of voluntary withdrawal.
  4. *Ops Triage*: 24/7 designated safety triage monitor active during all pilot hours.
- **Retest Procedure**:
  - Dry-run enrollment of 2 test volunteer accounts and execute manual withdrawal purge script, verifying full record deletion.

---

### GATE 3: STAGE C — EXPANDED PILOT (50–100 PARTICIPANTS)

- **Formal Decision**: **FAIL / NOT READY**
- **Target Audience**: 50–100 participants across expanded corridors and transit hubs.
- **Deficiencies & Blocking Gaps**:
  1. **Absence of Automated Erasure**: A manual purge procedure is acceptable for 20 volunteers, but unacceptable and error-prone for 100 participants. An automated Cloud Task deletion worker is mandatory.
  2. **Unprovisioned Staging Cloud**: The staging environment must be physically deployed and running in GCP `asia-south1` with real Secret Manager integration.
  3. **Overpass Public Dependency**: Public Overpass server encounters frequent queue timeouts; an expanded pilot requires a dedicated OSM cache instance.
  4. **Small-Cohort $k$-Anonymity**: Sub-corridor metrics must implement $k \ge 5$ suppression to protect individual commuter movements.
- **Required Owner**: Backend Reliability Architect & Cloud Infrastructure Engineer.
- **Required Remediations**:
  1. Implement automated Cloud Task erasure pipeline for `DELETE /api/v1/users/me`.
  2. Deploy staging infrastructure to GCP `nirbhaya-safety-staging`.
  3. Implement $k \ge 5$ privacy suppression in `pilotPlatform.service.ts`.
- **Retest Procedure**:
  - Automated deletion test asserting zero remaining files in GCS and Firestore across 10 test accounts.

---

### GATE 4: STAGE D — PUBLIC PRODUCTION RELEASE

- **Formal Decision**: **GATED / NOT APPROVED**
- **Target Audience**: General public download and open community registration.
- **Deficiencies & Blocking Gaps**:
  1. **Mobile Background Execution**: A women's safety ecosystem cannot depend on mobile web browsers for public night travel. Public production demands a native app (Capacitor/Flutter) with `FOREGROUND_SERVICE_LOCATION` on Android and `allowsBackgroundLocationUpdates` on iOS.
  2. **Institutional Emergency Services Integration**: Formal MOUs and verified digital dispatch APIs with Pune City Police / Maharashtra Police (Dial 112) are required before public release.
  3. **90-Day Empirical Validation**: Public release requires completing the full 90-day pilot to evaluate empirical false-alarm rates and model drift.
  4. **Formal Legal Privacy Compliance**: Formal audit under India Digital Personal Data Protection (DPDP) Act 2023.
- **Required Owner**: Executive Steering Committee, Legal Counsel, and Principal Mobile Architect.
- **Required Remediations**:
  1. Complete 90-day controlled pilot (Stages A and B).
  2. Develop native mobile app container with persistent foreground tracking notification.
  3. Execute formal police/civic institutional integration.
- **Retest Procedure**:
  - Full external penetration test, DPDP legal signoff, and 500-device field test.

---

## 3. AUDITOR SIGN-OFF

This gate review strictly reflects the technical, empirical, and architectural state of the NIRBHAYA codebase as of Phase 12. Build cleanliness and unit test results have not been accepted as substitutes for physical deployment and operational evidence.

**Sign-off**:  
*Independent Assurance Auditor*  
Principal Security Engineer, Firebase/GCP Auditor & AI Reliability Specialist
