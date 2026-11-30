# NIRBHAYA — Incident Response & Safety Escalation Plan

**Document Ref**: NIRBHAYA-SEC-INCIDENT-RESPONSE-v1.0  
**Authority**: Safety Ethics Committee & Principal Reliability Engineer  
**Scope**: Pune Controlled Pilot (Phases 10–11) & Production Systems  
**Review Frequency**: Bi-Weekly during Controlled Pilot  

---

## 1. Incident Severity Classification Matrix

| Severity Level | Definition | Response SLA | Response Team | Action Protocol |
|---|---|---|---|---|
| **P0 — Critical Safety Event** | A pilot volunteer reports a real-world physical threat, assault, or distress event during an active session | **Immediate (<5 mins)** | Safety Lead, Executive Sponsor, Municipal Liaison | Mobilize local assistance; trigger physical emergency protocol; suspend active drills |
| **P1 — High Outage** | Complete backend outage; Emergency SOS failing; Firebase Authentication outage | **<15 mins** | DevOps Lead, Firebase Architect, On-Call Engineer | Declare incident; fallback to client-side direct tel:112 links; execute disaster recovery |
| **P2 — Medium Degradation** | Live weather or Overpass API down; delay in non-emergency safety alerts | **<1 hour** | Backend Engineer, Data Engineer | Fall back to cached seeds and astronomical ephemeris; investigate provider upstream |
| **P3 — Low Glitch** | Minor UI rendering issue; delayed community report upvoting; telemetry drift | **<8 hours** | Frontend QA Engineer | Log bug in sprint backlog; deploy fix in scheduled release |

---

## 2. P0: Real-World Volunteer Emergency Protocol

If a pilot participant triggers an Emergency SOS during an actual real-world crisis:

```mermaid
sequenceDiagram
    participant User as Pilot Volunteer
    participant App as Mobile Web App
    participant BE as NIRBHAYA Backend
    participant Contacts as Trusted Circle
    participant Police as 112 / Beat Chowki

    User->>App: Tap Emergency Red SOS
    App->>BE: POST /api/v1/sos (Sub-500ms)
    BE->>Contacts: High-Priority FCM Push + SMS
    App->>User: Prompts 1-Tap 112 / 181 Dialer
    User->>Police: Direct Call with Stated Coordinates
    BE->>BE: Log incident to security audit collection
```

1. **Immediate Circle Dispatch**: Backend dispatches high-priority push and SMS alerts with coordinates to the user's trusted circle in $<500$ms.
2. **Helpline Display**: The PWA immediately presents the 1-tap dialer for **112 Police** and **181 Women Helpline** with the user's nearest landmark pre-filled.
3. **Pilot Oversight Escalation**: If the alert remains unacknowledged for $>10$ minutes, the On-Call Safety Lead contacts the participant's emergency contacts to verify physical well-being.
4. **Post-Incident Care**: The participant is offered free psychological counseling and legal support via partner Sakhi One-Stop Crisis Centers.

---

## 3. P1: Infrastructure Outage & Disaster Recovery

If Firebase or Google Cloud experiences a regional outage in `asia-south1` (Mumbai):

1. **Client-Side Autonomous Failover**:
   - `public/app.js` detects network disconnection or HTTP 5xx responses.
   - The UI immediately disables AI threat score badges and displays the prominent banner:
     *"Safety Network Operating in Offline Standalone Mode. Emergency Helplines (112, 1091) remain fully functional via direct dial."*
   - The SOS button continues to work offline by queuing the incident and presenting the phone's native dialer to call 112 directly.
2. **Cloud Functions Failover**:
   - Re-route DNS via Cloudflare / Google Cloud Armor to secondary Cloud Run instance in `asia-south2` (Delhi).
3. **Database Recovery**:
   - Firestore multi-region automated failover guarantees $99.999\%$ data availability.

---

## 4. False Alarm Mitigation & Panic Prevention

A critical risk in personal safety apps is inducing panic through over-sensitive alert triggers.

1. **Debounce Safeguard**: The system enforces a 15-minute cooldown (`debounceCooldownMinutes: 15`) per alert category per user.
2. **Quiet Hours Shield**: Non-emergency alerts (low/medium severity) are muted during quiet hours (e.g. 23:00–06:00) unless an active Emergency SOS is declared.
3. **All Clear Protocol**: If a user cancels an alert by mistake, the backend immediately broadcasts an *"All Clear"* notice with the user's reason to calm emergency contacts.

---

## 5. Post-Incident Review & Regulatory Reporting

Following any P0 or P1 incident:
1. **Blameless Post-Mortem**: Conducted within 24 hours with all engineering and safety leads.
2. **Root Cause Analysis (RCA)**: Document timeline, trigger, mitigation actions, and preventative measures.
3. **Municipal Notification**: If an incident involved local infrastructure failure (e.g. fallen light pole or open manhole), the report is escalated to PMC/PCMC ward commissioners for civic remediation.
