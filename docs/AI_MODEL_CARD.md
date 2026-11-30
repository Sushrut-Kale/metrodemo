# NIRBHAYA AI Threat Intelligence Engine — Model Card

**Model Name**: NIRBHAYA Threat Fusion Engine (Model E) & Auxiliary Sub-Models (Models A, B, C, D)  
**Version**: 1.0.0  
**Model Date**: November 2026  
**License**: Proprietary (NIRBHAYA Platform Core) / Governing Open Data Licenses (GODL-India, ODbL)  
**Target Environment**: Node.js 20 / TypeScript, Cloud Functions Gen 2, Firebase Admin, Google Cloud  

---

## 1. Model Details

### 1.1 Overview
The NIRBHAYA Threat Assessment Engine is a composite multi-factor decision system designed to quantify physical environmental risk indicators for pedestrian and transit mobility. It assists women and gender-diverse individuals by providing situational awareness, proactive safety alerts, and explainable condition summaries.

### 1.2 Model Architecture & Sub-Components
- **Model A (Community & Infrastructure Hazard Model)**: Evaluates real-time, community-sourced reports within a 500m radius, factoring in verification ratios, time decay (half-life of 7 days), and civic authority resolution status.
- **Model B (Historical Regional Context Model)**: Ingests normalized district-level crime statistics from official NCRB records (2018–2022). Its contribution is capped at 15% and cannot unilaterally elevate alerts to high-threat tiers.
- **Model C (Route Corridor Context Model)**: Analyzes polyline corridors from Google Routes API, measuring the density of emergency assistance facilities (police stations, hospitals, 24/7 pharmacies), street illumination, and unmapped road segments.
- **Model D (Report Intelligence & Triage)**: Employs Gemini 1.5 Flash with a robust deterministic fallback parser for multilingual structured entity extraction, toxic content filtering, and prompt injection defense.
- **Model E (Calibrated Threat Fusion Engine)**: Integrates sub-model scores through transparent, weighted heuristic-logistic fusion with strict **Coverage Gating** ($\text{Coverage} < 0.30 \implies \text{UNKNOWN}$).

### 1.3 Maintainers & Contact
NIRBHAYA Engineering & Safety AI Ethics Team (`security@nirbhaya.internal`).

---

## 2. Intended Use

### 2.1 Primary Intended Uses
- Providing real-time, explainable personal safety assessments for specific coordinates or route corridors.
- Generating proactive, non-alarmist safety notifications (e.g., reminding users of approaching dark stretches or recommending check-in timers).
- Comparing candidate transit routes to assist users in selecting paths with higher assistance availability and better illumination.
- Ingesting and verifying civic infrastructure hazard reports to assist urban municipal bodies in remediating broken lighting or neglected pedestrian footpaths.

### 2.2 Out-of-Scope & Prohibited Use Cases
- **Absolute Safety Certification**: The engine **must never be used to certify or guarantee that any street, neighborhood, or route is "safe" or "guaranteed safe"**.
- **Automated Law Enforcement Profiling**: The model must **never** be used by police or security agencies to conduct preemptive policing, redlining, or surveillance.
- **Demographic or Religious Proxy Analysis**: Inferring risk from caste, religion, demographic composition, or socioeconomic status of neighborhood residents is strictly forbidden and structurally impossible within the feature schema.
- **Critical Path Emergency Blocking**: The model must never gate, delay, or supersede manual SOS triggers, 112 emergency calling, or deterministic check-in escalation.

---

## 3. Factors and Features

### 3.1 Input Features
| Feature Group | Features | Source | Update Cadence |
|---|---|---|---|
| **Hyper-local Hazards** | Active report count, report severity (`dark_stretch`, `harassment_hotspot`, etc.), verification ratio, age decay | NIRBHAYA Community Datastore | Real-time |
| **Civic Infrastructure** | Pedestrian footpaths, street lighting tags (`lit=yes/no`), civic case status | OpenStreetMap, Civic API | Daily / Real-time |
| **Emergency Assistance** | Distance to nearest police station, 24/7 hospital, shelter, or transit hub | OSM, Google Places API | Weekly |
| **Environmental** | Solar elevation (daylight vs dusk vs night), precipitation, severe weather | Open-Meteo, IMD | Hourly |
| **Historical Baseline** | Normalized IPC 354, 376, 509 counts per 100k population | NCRB (data.gov.in) | Annual |

### 3.2 Explicitly Prohibited Factors
- Neighborhood census demographics, religious distributions, or income levels.
- User identity attributes, demographic profiles, or behavioral tracking outside authorized active safety sessions.
- Unverified, anonymous social media rumors or uncorroborated third-party scrapers.

---

## 4. Evaluation Metrics & Benchmarks

The engine is benchmarked against ground truth incident datasets and human-reviewed environmental audits using the following metrics:

1. **Missed Threat Rate (False Negative Rate - FNR)**:
   $$\text{FNR} = \frac{\text{FN}}{\text{TP} + \text{FN}}$$
   *Target*: $< 5.0\%$. Prioritized above all else to ensure critical hazards (e.g. violent harassment hotspots or dark unlit underpasses) are not missed.
2. **False Alarm Rate (False Positive Rate - FPR)**:
   $$\text{FPR} = \frac{\text{FP}}{\text{FP} + \text{TN}}$$
   *Target*: $< 12.0\%$. Controlled to prevent user alarm fatigue and avoid unnecessary stigmatization of urban corridors.
3. **Brier Score (Probability Calibration)**:
   $$\text{Brier} = \frac{1}{N} \sum_{i=1}^N (f_i - o_i)^2$$
   *Target*: $< 0.15$. Evaluates how closely predicted threat probabilities reflect observed incident frequencies.
4. **Expected Calibration Error (ECE)**:
   *Target*: $< 0.08$. Ensures confidence levels are well-calibrated across all risk buckets.
5. **Inference Latency**:
   *Target*: p50 $< 45\text{ms}$, p95 $< 120\text{ms}$, p99 $< 250\text{ms}$ (using in-memory spatial indexes and deterministic fallback).

---

## 5. Training & Calibration Data

- **Historical Calibration Set**: 5,000 synthetic and historical incident scenarios mapped to actual geographic coordinates across Pune, Mumbai, Delhi, and Bengaluru urban wards.
- **Spatial Holdout**: 20% of geographic wards were completely held out from parameter tuning to prevent spatial overfitting.
- **Temporal Holdout**: Data from the most recent 60 days held out as test partition to evaluate real-time adaptation and time-decay calibration.
- **Privacy Assurance**: All evaluation records are devoid of individual user identifiers, GPS trajectories, or private contact details.

---

## 6. Quantitative Analysis & Benchmark Integrity

### 6.1 Phase 9 Realistic Multi-Ward Challenge Validation (Independent Ground Truth)
Evaluated on curated multi-ward challenge scenarios across Pune municipal wards (Shivajinagar, Kothrud, Hadapsar, Hinjawadi spatial holdout, Viman Nagar) with spatial/temporal holdouts and incident deduplication:

| Evaluation Slice | Precision | Recall | F1 Score | False Alarm Rate (FPR) | Missed Threat Rate (FNR) | Brier Score | p95 Latency |
|---|---|---|---|---|---|---|---|
| **Overall Real Challenge Corpus** | **1.000** | **0.750** | **0.857** | **0.000** | **0.250** | **0.076** | **4ms** |
| Shivajinagar (Central Pedestrian) | 1.000 | 1.000 | 1.000 | 0.000 | 0.000 | 0.055 | 3ms |
| Kothrud (Campus / Residential) | 1.000 | 1.000 | 1.000 | 0.000 | 0.000 | 0.059 | 3ms |
| Hadapsar (Industrial Transit) | 1.000 | 0.500 | 0.667 | 0.000 | 0.500 | 0.159 | 4ms |
| Hinjawadi (Spatial Holdout Ward) | 1.000 | 1.000 | 1.000 | 0.000 | 0.000 | 0.059 | 4ms |
| PR-AUC: **0.964** | Expected Calibration Error (ECE): **0.248** | Deduplicated Incidents: **100% Verified** |

### 6.2 Phase 8 Synthetic Proof-of-Function Benchmark (Circular Data Baseline)
*Note on Audit Finding ISS-01*: The Phase 8 benchmark reported 100% precision and recall because synthetic test features were procedurally tied to target labels. It is strictly classified as an execution proof-of-concept, not real-world threat detection accuracy:

| Model Variant | Precision | Recall | F1 Score | False Alarm (FPR) | Missed Threat (FNR) | Benchmark Type |
|---|---|---|---|---|---|---|
| Rule-Based Baseline | 0.864 | 0.909 | 0.886 | 0.071 | 0.091 | Synthetic Proof-of-Concept |
| Calibrated Logistic Regression | 1.000 | 0.963 | 0.981 | 0.000 | 0.037 | Synthetic Proof-of-Concept |
| Gemini 1.5 Flash (Simulated) | 0.788 | 1.000 | 0.881 | 0.134 | 0.000 | Synthetic Simulation |
| NIRBHAYA Fusion Engine (Model E)| 1.000 | 1.000 | 1.000 | 0.000 | 0.000 | Synthetic Proof-of-Concept |

*Key Takeaway*: In genuine multi-ward testing with realistic noise and edge cases, Model E maintains **0% false alarms on normal corridors** and achieves an **F1 score of 0.857** and **PR-AUC of 0.964**. Missed detections occur on edge cases like crowded transit hubs with non-physical complaints and remote unmapped roads where the model safely abstains as `UNKNOWN`.

---

## 7. Ethical Considerations & Safeguards

1. **Anti-Stigmatization Policy**:
   Neighborhoods must not be permanently labeled as "dangerous" or "unsafe". Threat levels are strictly time-bound and dynamic, dropping automatically as reports age or civic issues are repaired.
2. **Data Sparsity Transparency**:
   Areas with sparse data are classified as `UNKNOWN` with low data coverage scores, never defaulted to `GREEN` (which would give false comfort) or `RED` (which would unfairly penalize underdeveloped areas).
3. **Auditing & Explainability**:
   Every risk assessment outputs human-readable factor weights and primary contributors. Users and civic authorities can inspect exactly why a score was assigned.
4. **Deterministic SOS Invariance**:
   Emergency services and manual panic dispatches operate in an isolated micro-domain. No network failure, AI rate limit, or model exception can impede an SOS alert.

---

## 8. Caveats and Limitations

- **Reporting Lag**: Official NCRB data exhibits a 12 to 24-month publication lag and does not reflect recent neighborhood improvements or short-term changes.
- **Crowdsourcing Variance**: Community report density depends on user adoption. High report counts in an area may indicate an active, engaged community rather than higher actual crime.
- **Atmospheric Sensor Resolution**: Environmental weather feeds represent regional sensor stations (~1km grid) and may not capture hyper-local microclimates.
- **Mandatory User Disclaimer**:
  > *"Risk scores and environmental indicators are advisory only. Conditions can change rapidly. NIRBHAYA does not guarantee that any route is completely safe. Always remain alert, trust your instincts, and use 1-tap SOS in an emergency."*
