# NIRBHAYA PHASE 12 — CONSENT AND DATA ERASURE VERIFICATION REPORT

**Auditor Role**: Principal Privacy Engineer & Compliance Auditor  
**Scope**: Consent lifecycle, participant enrollment, voluntary withdrawal, account deletion endpoints, and data retention across Firestore, Cloud Storage, and BigQuery.  
**Primary Finding**: The claimed "Complete account erasure within 48 hours" is **NOT SUPPORTED by current automated code**. Account deletion is currently a soft-delete with auth revocation.

---

## 1. CONSENT LIFECYCLE AUDIT

```
[ User Onboarding / Registration ]
                 │
                 ▼
 [ Explicit Research Consent Modal ]  ◄── Enforces bilingual opt-in
                 │
      ┌──────────┴──────────┐
      ▼                     ▼
[ Consent Given ]     [ Consent Refused ]
      │                     │
      ▼                     ▼
Persist record:        Registration Aborted:
- hasConsented: true   HTTP 400 Bad Request
- registeredAt: ISO    "Explicit consent required"
- cohort: assigned
```

### 1.1 Enforcement Verification
- Tested in [tests/phase11Staging.test.ts](file:///s:/metrodemo/tests/phase11Staging.test.ts) line 260. Calling `registerParticipant` with `hasConsented: false` throws an explicit validation error: *"Explicit participant research consent is required to join the pilot cohort."*
- Consent records are stored in `pilotParticipants` Firestore collection with immutable timestamp and user identifier.

---

## 2. ACCOUNT DELETION WORKFLOW TRACE

The audit traced `DELETE /api/v1/users/me`, executed by `authService.deleteUserAccount(userId)` in [src/modules/auth/auth.service.ts](file:///s:/metrodemo/src/modules/auth/auth.service.ts) lines 185–218.

### 2.1 What the Current Code ACTUALLY Executes:
1. **Firestore User Document**: Updates `accountStatus: 'deleted'` and `updatedAt: Timestamp.now()`.
2. **Firebase Authentication**: Calls `auth.updateUser(userId, { disabled: true })` and `auth.revokeRefreshTokens(userId)`.
3. **Audit Log**: Inserts document into `auditLogs` with `action: 'USER_ACCOUNT_DELETED'`.

### 2.2 What the Current Code DOES NOT Execute:
```
+------------------------------------------------------------------------------------------------------------------+
|                                  DATA ERASURE AUDIT GAP ANALYSIS                                                 |
+--------------------------+-----------------------+--------------------+------------------------------------------+
| Data Storage Target      | Current Status        | Automated Scrub?   | Compliance & Privacy Risk                |
+--------------------------+-----------------------+--------------------+------------------------------------------+
| users collection         | Soft-deleted (flagged)| NO (doc persists)  | PII, name, and phone remain in Firestore |
+--------------------------+-----------------------+--------------------+------------------------------------------+
| Cloud Storage Evidence   | Retained indefinitely | NO                 | Encrypted photos/audio remain in bucket  |
| (privateEvidence bucket) |                       |                    |                                          |
+--------------------------+-----------------------+--------------------+------------------------------------------+
| privateEvidence metadata | Retained indefinitely | NO                 | Vault references remain in Firestore     |
+--------------------------+-----------------------+--------------------+------------------------------------------+
| safetyHeartbeats &       | Retained indefinitely | NO                 | Raw GPS points and accuracy meters remain|
| locationUpdates          |                       |                    | in Firestore collections                 |
+--------------------------+-----------------------+--------------------+------------------------------------------+
| safetySessions           | Retained indefinitely | NO                 | Historical journey start/end points stay |
+--------------------------+-----------------------+--------------------+------------------------------------------+
| emergencyAlerts          | Retained indefinitely | NO                 | Prior alert locations remain in database |
+--------------------------+-----------------------+--------------------+------------------------------------------+
| trustedContacts          | Retained indefinitely | NO                 | Guardian names and phone numbers remain  |
+--------------------------+-----------------------+--------------------+------------------------------------------+
| FCM Push Tokens          | Retained indefinitely | NO                 | Device tokens remain in user doc         |
+--------------------------+-----------------------+--------------------+------------------------------------------+
| BigQuery Telemetry       | Anonymized metrics    | N/A                | Alert counts (zero PII, compliant)       |
+--------------------------+-----------------------+--------------------+------------------------------------------+
```

---

## 3. AUDIT OF THE 48-HOUR DELETION CLAIM

- **Previous Claim**: Phase 10 and Phase 11 documents promised: *"Voluntary withdrawal data deletion within 48 hours for any pilot participant."*
- **Audit Reality**: There is **no scheduled Cloud Function, Cloud Task, or cron job** that executes physical deletion or data anonymization after the user flags their account as deleted.
- **Audit Mandate**:
  > **STRICT INSTRUCTION**: NIRBHAYA must **STOP** advertising automated 48-hour data erasure until the automated physical purge worker is implemented and verified. For Stage B, participant withdrawal must be handled via a **documented manual operations procedure** within the 48-hour SLA.

---

## 4. LAWFUL MINIMAL RETENTION & EVIDENCE EXCEPTIONS

In accordance with privacy standards (DPDP Act 2023 / GDPR) and Indian criminal procedure:

1. **Audit Logs (Lawful Retention Exception)**:
   - Security audit logs in `auditLogs` (e.g. `USER_ACCOUNT_DELETED`, `EMERGENCY_SOS_RED`) must be retained for 180 days to prove compliance and prevent non-repudiation in criminal investigations.
   - PII in audit logs is strictly limited to `actorId` (UUID) with zero coordinates or personal notes.
2. **Active Incident Evidence Vault**:
   - If a user has an active, reported criminal incident under active investigation by law enforcement, private evidence cannot be destroyed prematurely if a lawful preservation order has been served.
   - For all other cases, user-requested deletion must purge evidence within 48 hours.

---

## 5. REQUIRED AUTOMATED ERASURE PIPELINE ARCHITECTURE

Before expanding to **Stage C (50–100 participants)**, an automated deletion pipeline must be deployed:

```
[ User Calls DELETE /api/v1/users/me ]
                 │
                 ▼
    [ Soft Delete & Auth Revocation ]
                 │
                 ▼
[ Enqueue Cloud Task: purge_user_data (delay: 0h) ]
                 │
                 ├─► 1. Delete all files in gs://.../evidence/{userId}/*
                 ├─► 2. Delete Firestore docs: privateEvidence where userId == {userId}
                 ├─► 3. Delete Firestore docs: safetyHeartbeats where userId == {userId}
                 ├─► 4. Delete Firestore docs: locationUpdates where userId == {userId}
                 ├─► 5. Delete Firestore docs: trustedContacts where userId == {userId}
                 ├─► 6. Anonymize emergencyAlerts: mask lastKnownLocation, wipe notes
                 └─► 7. Hard-delete user document from users collection
```

---

## 6. STAGE B INTERIM MANUAL PURGE PROCEDURE

For the 20–30 Stage B volunteers:
1. When a volunteer requests withdrawal, the Lead Operations Coordinator logs the request in the secure operations audit register.
2. Within 24 hours, an authorized administrator executes the manual administrative purge script:
   ```bash
   npx ts-node scripts/ops-manual-purge-user.ts --userId=<TARGET_UID>
   ```
3. A confirmation receipt with timestamp and purged record count is provided to the participant within 48 hours.
