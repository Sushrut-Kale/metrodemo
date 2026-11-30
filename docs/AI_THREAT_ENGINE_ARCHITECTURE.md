# NIRBHAYA AI Threat Intelligence Engine — System Architecture

**Version**: 1.0.0 (Phase 8 Production Hardening)  
**Authors**: Senior AI/ML Architect, Geospatial Intelligence Engineer & Reliability Architect  
**Classification**: Technical Architectural Specification  

---

## 1. Executive Summary & Design Invariants

The **NIRBHAYA AI Threat Intelligence Engine** provides explainable, multi-source, privacy-preserving personal safety assessments for women and gender-diverse individuals navigating urban environments.

### Core Non-Negotiable Invariants
1. **Zero Safe Claims**: The engine **never claims that a route, street, or location is 100% safe or guaranteed safe**. All assessments are presented as objective condition observations and caution levels.
2. **Deterministic SOS Independence**: The AI Threat Engine is **never on the critical path of emergency SOS dispatches**. If AI services fail, timeout, or return ambiguous results, manual SOS and deterministic check-in escalation execute unhindered.
3. **No Demographic or Stereotypical Profiling**: Models **never use caste, religion, ethnicity, gender ratios, or neighborhood demographics as proxies for danger**.
4. **Historical Statistics ≠ Real-Time Danger**: Coarse historical crime statistics (e.g. district-level annual NCRB summaries) are categorized as general informational background only. They are strictly prohibited from driving RED or ORANGE high-threat alerts on a specific street.
5. **Fail-Safe Graceful Degradation**: When network connectivity, Gemini, or Maps APIs are unreachable, the engine outputs `UNKNOWN` risk levels with explicit data-coverage disclosures rather than silently guessing or treating missing data as safe.

---

## 2. Multi-Model Pipeline Architecture

The engine employs a modular ensemble architecture where distinct specialized sub-models feed into a transparent **Threat Fusion Engine**:

```
+---------------------------------------------------------------------------------------------------+
|                                  DATA INGESTION & NORMALIZATION PIPELINE                          |
|  - NCRB District Crime Archives (GODL-India)        - OSM Infrastructure (ODbL Overpass API)       |
|  - NIRBHAYA Community Reports & Civic Cases         - IMD/Open-Meteo Environmental Context         |
+---------------------------------------------------------------------------------------------------+
                                                  |
           +--------------------------------------+--------------------------------------+
           |                                      |                                      |
           v                                      v                                      v
+-----------------------+              +-----------------------+              +-----------------------+
|        MODEL A        |              |        MODEL B        |              |        MODEL C        |
|  Infrastructure &     |              |  Historical Context   |              |     Route Context     |
|   Community Threat    |              |       Baseline        |              |        Engine         |
|                       |              |                       |              |                       |
| - Recent reports      |              | - NCRB Crime Categories|              | - Length & duration   |
| - Report verification |              | - District boundaries |              | - Assistance point    |
| - Report age decay    |              | - Reporting lag metric|              |   density             |
| - Civic fix status    |              | - Coarse area context |              | - Missing data ratio  |
+-----------------------+              +-----------------------+              +-----------------------+
           |                                      |                                      |
           +--------------------------------------+--------------------------------------+
                                                  |
                                                  v
                               +-------------------------------------+
                               |               MODEL E               |
                               |        THREAT FUSION ENGINE         |
                               |                                     |
                               | - Transparent Calibrated Scoring    |
                               | - Rule-based indicators             |
                               | - Decision threshold verification   |
                               | - Data freshness & coverage weights |
                               +-------------------------------------+
                                                  |
                    +-----------------------------+-----------------------------+
                    v                                                           v
+---------------------------------------+                   +---------------------------------------+
|          RISK ASSESSMENT API          |                   |       PROACTIVE SAFETY ALERTS         |
|  POST /api/v1/threat/assess           |                   |  GET /api/v1/threat/alerts            |
|  GET  /api/v1/threat/routes           |                   |  - Stale observation notice           |
|  - GREEN, AMBER, ORANGE, RED, UNKNOWN |                   |  - Approaching check-in deadline      |
|  - Full Explainability Factors        |                   |  - Mapped assistance notifications    |
+---------------------------------------+                   +---------------------------------------+
```

---

## 3. Detailed Component Specifications

### 3.1 Model A: Infrastructure & Community Threat Model
- **Inputs**:
  - `activeReportsCount`: Reports within 500m radius created in past 30 days.
  - `verificationRatio`: $\frac{\text{upvotes}}{\text{upvotes} + \text{downvotes} + 1}$.
  - `timeDecayWeight`: Exponential decay half-life of 7 days: $W(t) = e^{-\frac{\Delta t}{\tau}}$.
  - `civicStatusDiscount`: If report `civicStatus == 'resolved'`, threat weight is reduced by 85%.
  - `issueSeverity`:
    - `dark_stretch`: High impact on evening mobility.
    - `broken_footpath`: Moderate impact on pedestrian mobility.
    - `inaccessible_transit`: Moderate impact on transit access.
    - `harassment_hotspot`: High impact requiring immediate verification.

### 3.2 Model B: Historical Context Model
- **Inputs**: Official district-level statistics from NCRB Compendium (2018–2022).
- **Function**: Normalizes regional reporting trends per 100,000 population.
- **Constraints**:
  - Max contribution to overall threat score capped at **15%**.
  - Historical data cannot unilaterally elevate an alert from GREEN to ORANGE or RED.
  - Always rendered with the disclaimer: *"District-wide historical records do not represent current block-level safety."*

### 3.3 Model C: Route Context Model
- **Inputs**:
  - Turn-by-turn trajectory coordinates from Google Routes API.
  - Mapped assistance points along route corridor (500m buffer).
  - Unmapped / missing data segment ratio ($\frac{\text{unmappedLength}}{\text{totalLength}}$).
  - Time of travel (dusk/night vs daylight).
- **Function**: Evaluates alternate route options, highlighting active commercial corridors and verified facilities without declaring any route "safe".

### 3.4 Model D: Report Classification & Content Intelligence
- **Implementation**: Google Gemini 1.5 Flash with deterministic fallback parser.
- **Function**:
  - Structured entity extraction from free-text reports.
  - Multilingual support (Marathi, Hindi, English).
  - Automated toxic/spam filtration and prompt injection defense.
  - Retains raw submitted text alongside AI classification for human moderator audit.

### 3.5 Model E: Threat Fusion Engine & Calibration
- **Formula**:
  $$\text{RawScore} = w_A S_A + w_B S_B + w_C S_C + w_{\text{Env}} S_{\text{Env}}$$
  Where weights $w_A = 0.55$, $w_B = 0.15$, $w_C = 0.20$, $w_{\text{Env}} = 0.10$.
- **Data Coverage Gating**:
  $$\text{Coverage} = \frac{\text{Available Observations}}{\text{Expected Baseline Observations}}$$
  If $\text{Coverage} < 0.30$, score is overridden to `UNKNOWN` with an explicit notice: *"Insufficient localized data available for this area."*

---

## 4. Threat Level Classification Matrix

| Level | Score Range | Primary Triggers | Actionable User Guidance |
|---|---|---|---|
| **GREEN** | 0.00 – 0.25 | High data coverage, zero active hazard reports, verified assistance points within 1km. | Normal caution; emergency options remain 1-tap away. |
| **AMBER** | 0.26 – 0.55 | Recent unverified lighting complaints, broken footpaths, or travel during late-night hours in isolated stretches. | Stay aware of surroundings; keep check-in timers enabled. |
| **ORANGE** | 0.56 – 0.85 | Multiple community-verified hazards, dark underpasses, low transit availability. | Consider alternate well-lit routes; share live journey session with trusted circle. |
| **RED** | 0.86 – 1.00 | Active urgent safety incidents, severe harassment verified within 2 hours, or user-triggered SOS. | Immediate preventive alert; direct 1-tap call to 112 / 181 presented. |
| **UNKNOWN**| N/A | Missing reports, unmapped road data, or telemetry staleness > 30 days. | Explicit notice that lack of data does NOT imply safety. |

---

## 5. Security & Privacy Guarantees
- **Differential Privacy in Spatial Aggregation**: Coordinates are quantized to 3 decimal places (~110m grid) for public threat queries.
- **Zero Raw Journey Exposure**: Civic dashboard and external analytics only ingest anonymized, aggregated cluster statistics.
- **Audit Trails**: Every threat score generation produces an immutable audit record in Firestore `threatAuditLogs`.
