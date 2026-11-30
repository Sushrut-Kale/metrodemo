# NIRBHAYA — Controlled Pune Pilot Operations Runbook

**Document Ref**: NIRBHAYA-OPS-RUNBOOK-v1.0  
**Pilot Authority**: Pune Pilot Working Group & Safety Ethics Committee  
**Target Duration**: 90 Calendar Days  
**Pilot Corridors**: Shivajinagar, Kothrud, Hinjawadi, Hadapsar, Viman Nagar  
**Classification**: OPERATIONAL MANUAL / PILOT LEADS ONLY  

---

## 1. Ethical Invariants & Golden Rules

> [!CAUTION]
> **RULE 1 — ZERO INTIMIDATION / SAFE CONDUCT ONLY**:
> **Volunteers must NEVER be directed or encouraged to deliberately enter dark stretches, unlit alleys, or unsafe environments.**
> NIRBHAYA evaluates conditions encountered during ordinary, necessary daily commutes (work, study, transit). The platform must never be tested through manufactured endangerment.

> [!IMPORTANT]
> **RULE 2 — INFORMED VOLUNTARY PARTICIPATION**:
> Participation is strictly voluntary. Any participant may withdraw at any time via a single tap in the settings screen or by emailing `privacy@nirbhaya.internal`. All associated personal data and session records will be deleted immediately.

> [!NOTE]
> **RULE 3 — ADVISORY NATURE OF ASSESSMENTS**:
> Threat assessments, condition observations, and alternative walking corridors are strictly advisory. NIRBHAYA NEVER guarantees that any path is "100% safe" or free from danger.

---

## 2. Staged Rollout Schedule (90-Day Plan)

The Phase 10 report's proposed 250-volunteer limit is a **hard administrative ceiling**, NOT an immediate recruitment target. Deployment must strictly follow three incremental stages:

```mermaid
flowchart LR
    A[Stage A: Internal Testers<br/>5–10 participants<br/>Days 1–14] -->|Pass Safety Audit| B[Stage B: Cohort Pilot<br/>20–30 volunteers<br/>Days 15–45]
    B -->|Pass Reliability Review| C[Stage C: Expanded Pilot<br/>50–100 participants<br/>Days 46–90]
    C -->|90-Day Final Review| D[Public Production Evaluation<br/>Municipal Sign-off]
```

### Stage A: Internal System & Security Verification (Days 1–14)
- **Cohort Size**: 5–10 internal team members and vetted QA testers.
- **Objectives**:
  - Verify PWA installability across diverse physical Android and iOS hardware.
  - Test deterministic SOS button under safe mock conditions.
  - Monitor API latency, battery drain, and false alarms.
  - Verify zero leakage of personal coordinates to public endpoints.
- **Stage Gate to Stage B**: Zero P0/P1 security bugs; $>99\%$ uptime; $<500$ms SOS dispatch.

### Stage B: Controlled Volunteer Pilot (Days 15–45)
- **Cohort Size**: 20–30 consenting volunteers across PMC & PCMC (approx. 5 volunteers per corridor).
- **Target Profiles**: IT night-shift commuters in Hinjawadi/Magarpatta, university students in Kothrud/Shivajinagar.
- **Objectives**:
  - Evaluate real-world helpfulness of proactive safety alerts.
  - Gather feedback on infrastructure hazard reporting and civic upvoting.
  - Measure false alarm rates (target $<5\%$).
- **Stage Gate to Stage C**: $>85\%$ alert helpfulness ratio; $<5\%$ false alarms; zero safety incidents.

### Stage C: Expanded Community Pilot (Days 46–90)
- **Cohort Size**: Expand gradually towards 50–100 active participants.
- **Objectives**:
  - Test spatial deduplication and civic case resolution with municipal beat chowkis.
  - Monitor data drift in AI threat models.
  - Prepare final 90-day evaluation report for municipal authorities.

---

## 3. Volunteer Onboarding & Informed Consent Workflow

1. **Invitation & Vetting**: Safety leads share private onboarding links (`https://nirbhaya-staging.web.app/index.html?pilot=true`) with invited participants.
2. **Consent Presentation**: Screen 1 & Screen 2 present the clear, plain-language informed consent notice:
   - *"NIRBHAYA is an experimental safety companion undergoing controlled evaluation."*
   - *"Your live location is never tracked continuously or shared with advertisers."*
   - *"Emergency SOS is completely deterministic and independent of AI models."*
3. **Cohort Selection**: Volunteers select their commuter cohort (`pune_student`, `pune_it_commuter`, `pune_transit_pedestrian`, `general`).
4. **Trusted Contact Setup**: Users add at least 1 verified emergency contact.
5. **Privacy Preset**: Users configure their preferred sharing mode (e.g. *Friends First*).

---

## 4. Participant Support & Emergency Contacts

Volunteers have direct access to 24/7 internal test support:
- **Pilot Hotline**: `+91-20-2553-SAFE` (Staffed 17:00–02:00 IST)
- **Dedicated Telegram Support Group**: `@NirbhayaPunePilotSupport`
- **Email Support**: `pilot-support@nirbhaya.internal`
- **Official Emergency Helplines**: 112 (National), 1091 (Women Police), 181 (Sakhi One Stop Centre), 108 (Ambulance).

---

## 5. Volunteer Withdrawal & Data Deletion Protocol

In accordance with India's Digital Personal Data Protection Act (DPDPA 2023) and the NIRBHAYA Privacy Charter:

1. **1-Tap In-App Withdrawal**:
   - Volunteer navigates to Screen 14 (Privacy Settings) > Tap *"Withdraw from Pilot & Delete Data"*.
2. **Automated Deletion Process**:
   - Status updated to `isActive: false` in `pilotParticipants`.
   - All historical safety sessions, location breadcrumbs, and heartbeats are permanently purged from Firestore.
   - Any filed community reports have their internal `reporterUserId` permanently scrubbed, preserving only the anonymous physical infrastructure observation.
   - Confirmation email sent within 60 seconds confirming complete deletion.
