# NIRBHAYA — Pune Controlled Safety Pilot Operational Guide

**Document Ref**: NIRBHAYA-DOC-PUNE-PILOT-v10  
**Status**: APPROVED FOR CONTROLLED PILOT  
**Pilot Location**: Pune Municipal Corporation (PMC) & Pimpri Chinchwad Municipal Corporation (PCMC)  
**Target Duration**: 90 Calendar Days (Phase 10 Deployment)  
**Oversight**: Pune Pilot Working Group & Safety Ethics Committee  

---

## 1. Executive Summary & Objective

The **NIRBHAYA Pune Pilot** is a controlled, human-in-the-loop field evaluation designed to validate the reliability, explainability, and safety of the NIRBHAYA Personal Safety Ecosystem in real-world urban and suburban transit corridors.

### Core Objectives:
1. **Validate Live Multi-Source Ingestion**: Verify real-time integration of official NCRB 2022 crime baselines, OpenStreetMap pedestrian/amenity layers via Overpass API, and Open-Meteo atmospheric telemetry.
2. **Evaluate First-Party Hazard Clustering**: Measure the efficacy of 100m spatial and 4-hour temporal deduplication in preventing panic-inducing noise while elevating verified infrastructure gaps (unlit stretches, broken footpaths, deserted underpasses).
3. **Assess Preventive Alert Helpfulness**: Measure real-world commuter response to proactive alerts (target $>85\%$ helpfulness ratio, $<5\%$ false alarms).
4. **Enforce Ethical & Privacy Invariants**: Guarantee zero user movement tracking, zero neighborhood danger stigmatization, and 100% deterministic isolation of Emergency SOS.

---

## 2. Pilot Corridors & Bounding Box Specifications

Five distinct high-density corridors were selected across PMC and PCMC, representing diverse mobility archetypes (university campus, residential transit, IT tech parks, industrial freight, and airport connectivity):

| Corridor Key | Ward / Municipal Area | Urban Archetype | Bounding Box (S, W, N, E) | Target Cohort |
|---|---|---|---|---|
| `shivajinagar` | Shivajinagar & FC Road (PMC) | Central transit hub, metro station, educational institutions (COEP, Fergusson) | `18.515, 73.830, 18.545, 73.860` | Student commuters & metro pedestrians |
| `kothrud` | Kothrud & Karve Road (PMC) | Dense residential, student hostels, coaching hubs (MIT, Cummins) | `18.490, 73.795, 18.520, 73.830` | Women students & evening walkers |
| `hinjawadi` | Rajiv Gandhi Infotech Park & Wakad (PCMC) | High-volume evening tech shift transit, highway intersections | `18.570, 73.710, 18.610, 73.765` | Late-night IT commuters & cab users |
| `hadapsar` | Hadapsar, Magarpatta & SP Infocity (PMC) | Industrial-IT transition, bus terminals, suburban freight corridors | `18.485, 73.910, 18.525, 73.950` | Transit commuters & office workers |
| `viman_nagar` | Viman Nagar & Airport Road (PMC) | Airport arterial, retail malls, hostels (Symbiosis corridor) | `18.550, 73.900, 18.580, 73.935` | Airport shift workers & students |

```mermaid
flowchart LR
    A[Hinjawadi IT Corridor<br/>Phase 1 & Wakad] --- B[Shivajinagar Central Hub<br/>Metro & University]
    B --- C[Kothrud Student Zone<br/>Karve Road]
    B --- D[Viman Nagar<br/>Airport Arterial]
    B --- E[Hadapsar Hub<br/>Magarpatta / SP Infocity]
```

---

## 3. Volunteer Recruitment & Cohort Structure

### 3.1 Cohort Definitions
Participation is strictly voluntary and capped at **250 verified participants** across 4 cohorts during Phase 10:
- **`pune_student`** (Target: 75 participants): University and hostel residents traveling between classes, libraries, and hostels during evening hours (17:00–22:00 IST).
- **`pune_it_commuter`** (Target: 75 participants): IT professionals commuting to/from Hinjawadi or Magarpatta during late-night shift handovers (20:00–02:00 IST).
- **`pune_transit_pedestrian`** (Target: 50 participants): Commuters utilizing PMPML bus terminals, Pune Metro, and suburban railway stations.
- **`general`** (Target: 50 participants): General community members, night shift hospital staff, and local shopkeepers.

### 3.2 Informed Consent Requirements
In accordance with ethical oversight guidelines, participant enrollment (`POST /api/v1/pilot/participants/register`) enforces mandatory informed consent (`hasConsented: true`):
- Explicit disclosure that threat scores are advisory and non-guaranteed.
- Clear statement that live GPS trajectories are never recorded or stored.
- Right to withdraw at any time via a single tap in the settings screen.

---

## 4. Mobile Companion Web Experience (14 Screens)

Volunteers access the pilot platform through the mobile-first Progressive Web App located at `/public/index.html`:

| Screen # | Screen Title | Primary User Interaction | Safeguards Enforced |
|---|---|---|---|
| **1** | Onboarding & Language | Select `en` (English), `hi` (हिंदी), or `mr` (मराठी) | Explains non-guarantee principles |
| **2** | Login & Volunteer Profile | Authenticate via Firebase Auth; enroll in pilot cohort | Stores zero PII in public collections |
| **3** | Home Safety Dashboard | View real-time localized threat condition & quick actions | Shows explainable factors, not fear scores |
| **4** | Interactive Pilot Map | Leaflet OSM map with police, hospitals, pharmacies, footpaths | Non-color distinct geometric symbols (WCAG) |
| **5** | Nearby Hazard Observations | View deduplicated active community hazard clusters | 100m / 4h spatial deduplication active |
| **6** | Threat Explanation Detail | Deconstructed breakdown of lighting, coverage, assistance | Never uses stigmatizing labels |
| **7** | Safe Route Comparison | Compare candidate walking corridors | Strictly disclaims "100% safe" claims |
| **8** | Emergency Helpline Directory | 1-tap call to 112, 1091 (Women), 181 (Sakhi), 108 | Direct tel: URIs independent of backend |
| **9** | Trusted Contacts & Circles | Configure emergency circle recipients | Recipient-specific granular permissions |
| **10** | Safety Journey Session | Set destination deadline with GPS heartbeat | Auto-escalation if check-in missed |
| **11** | 1-Tap Deterministic SOS | Broadcast emergency red alert to circle & emergency services | Isolated from AI & weather pipelines (<15ms) |
| **12** | Community Hazard Report | File broken streetlight, dark stretch, or broken footpath | Masked identity; optional anonymous mode |
| **13** | Preventive Alerts & History | Review proactive safety alerts with quiet hours controls | Configurable severity & quiet hours |
| **14** | Personal Privacy Settings | Select Friends First, Private Outing, or Family Only | Coordinates quantized to 110m grid |

---

## 5. Live Ingestion & Cadence Specifications

```mermaid
sequenceDiagram
    participant Sched as Cloud Scheduler / Timer
    participant Ingest as Dataset Ingestion Engine
    participant OSM as Overpass API (OSM)
    participant Met as Open-Meteo API
    participant Cache as In-Memory / Firestore Store

    Sched->>Ingest: Trigger Hourly Environmental Sync
    Ingest->>Met: GET /v1/forecast?current=temp,precipitation,visibility,is_day
    Met-->>Ingest: Return atmospheric JSON (200 OK)
    Ingest->>Cache: Cache quantized 1.1km grid cell (1h TTL)

    Sched->>Ingest: Trigger 12-Hour Overpass Refresh
    Ingest->>OSM: POST /api/interpreter (Overpass QL Bbox)
    OSM-->>Ingest: Return amenities, street lamps, footways
    Ingest->>Cache: Store amenities with ODbL attribution (12h TTL)
```

1. **NCRB Compendium Ingestion**: Read from official 2022 Table 3A records. Updated annually upon official NCRB publication. Read-only in production memory.
2. **OpenStreetMap Overpass Pipeline**: Polled every 12 hours for each of the 5 pilot bounding boxes with a 15-second timeout and exponential backoff retry.
3. **Open-Meteo Pipeline**: Polled hourly per quantized ~1.1km grid cell with a 4-second abort limit.
4. **Fail-Safe Fallbacks**: If Overpass is unreachable, cached seed amenities are used. If Open-Meteo is unreachable, astronomical solar calculations determine night status.

---

## 6. Live Hazard Processing & Spatial Deduplication

To avoid spam and duplicate clutter, the backend implements spatial and temporal clustering in `reports.service.ts`:

1. **Proximity Threshold**: 100 meters Haversine distance.
2. **Temporal Threshold**: Past 4 hours.
3. **Clustering Behavior**: When a new report is filed within 100m of an existing active report of the same `issueType`, it is NOT treated as a new incident. Instead:
   - The existing parent report receives a **+1 verification upvote**.
   - A verification record is saved linking the secondary user.
   - If total upvotes reach 3, `provenanceCategory` upgrades from `unverified_observation` to `community_confirmed`.
4. **Time Decay**: 7-day half-life exponential decay ($e^{-t / 168}$).
5. **Remediation Discount**: Once marked `resolved` by a municipal agent, the hazard score is discounted by 85%.

---

## 7. Civic Authority Integration & Remediation Protocol

NIRBHAYA operates in cooperation with municipal grievance redressal mechanisms:
- **PMC Disaster Management Cell**: Swargate, Shivajinagar, and Kothrud wards.
- **PCMC Smart City Operations Center**: Hinjawadi and Wakad corridors.
- **Police Beat Chowkis**: Verified locations of 14 local chowkis indexed in OpenStreetMap.
- **Resolution Verification**: Civic agents with `civic_agent` role verify physical repairs (e.g. replaced LED streetlights) and attach photo evidence via `PATCH /api/v1/civic/cases/:id`.

---

## 8. Pilot Supervision & Ethical Safeguards

Administrators oversee the pilot via `/pilot-dashboard.html` (`GET /api/v1/pilot/overview` and `GET /api/v1/pilot/model-monitor`):
1. **No Real-Time Trajectory Snooping**: The dashboard displays ONLY aggregated ward statistics. No administrator or user can view another user's live movements.
2. **No Neighborhood Stigmatization**: No ward is assigned a color code like "Dangerous Ward" or "High-Crime Zone". Threat assessments are strictly localized to specific street segments and conditions.
3. **Disaggregated Model Monitoring**: Metrics are strictly reported across 3 distinct tiers:
   - **Tier 1 (Synthetic Benchmark)**: 1,050 procedural samples (Code sanity check only).
   - **Tier 2 (Scenario Evaluation)**: 16 curated edge cases across 5 wards ($F_1 = 0.857$, Brier $= 0.076$, ECE $= 0.248$).
   - **Tier 3 (Empirical Pilot Outcomes)**: 105 real volunteer feedback submissions ($89.5\%$ helpfulness, $2.9\%$ false alarm rate).
