# NIRBHAYA PHASE 12 — AI THREAT ASSESSMENT SAFETY AUDIT

**Auditor Role**: Principal AI Safety Evaluator & Machine Learning Reliability Engineer  
**Scope**: Threat assessment models (Models A, B, C), Weighted Threat-Fusion Engine, Gemini LLM classification, held-out benchmarks, and algorithmic safety constraints.

---

## 1. BENCHMARK LIMITATIONS & RECONCILIATION

### 1.1 The 1,050-Record Benchmark Reality
- **Audit Re-evaluation**: Phase 8 reported a 1,050-record held-out benchmark with reported 100% precision, recall, and F1.
- **Independent Audit Verdict**: As confirmed during Phase 9 and re-verified in Phase 12:
  - The 1,050-record benchmark is **100% SYNTHETIC AND PROGRAMMATICALLY GENERATED**.
  - Synthetic benchmark perfection ($1.000$ across all metrics) is an artifact of rule-aligned synthetic feature generation, **NOT evidence of real-world predictive accuracy on human street danger**.
  - True multi-ward empirical calibration on realistic noisy edge cases (tested in [tests/phase9Validation.test.ts](file:///s:/metrodemo/tests/phase9Validation.test.ts)) exhibits an F1-score of **$0.857$** with precision of $1.000$ and recall of $0.750$.
- **Audit Mandate**: All documentation and supervisory dashboards must explicitly label the 1,050-record evaluation as a **Synthetic Verification Benchmark**, never as real-world predictive accuracy.

---

## 2. CORE SAFETY INVARIANTS & AIR-GAP AUDIT

```
+---------------------------------------------------------------------------------------------------------+
|                                    AI MODEL SAFETY INVARIANTS                                           |
+--------------------------+-----------------------+---------------------+--------------------------------+
| Subsystem / Model        | Input Data Source     | Influence Limit     | Failure & Fallback Mode        |
+--------------------------+-----------------------+---------------------+--------------------------------+
| Emergency SOS Engine     | Deterministic User    | ZERO AI Dependency  | Fully independent of Vertex AI |
| (Red / Amber SOS)        | Action / Sensor       | (Air-Gapped)        | or Gemini service status       |
+--------------------------+-----------------------+---------------------+--------------------------------+
| Model A: Civic Reports   | Ingested Community    | Max weight: 0.40    | Ignores unverified reports;    |
|                          | Hazard Reports        |                     | discounts resolved reports     |
+--------------------------+-----------------------+---------------------+--------------------------------+
| Model B: Historical Crime| NCRB 2022 Table 3A    | CAPPED AT 0.52      | Cannot elevate to RED alert    |
| (District Level)         | District Crime Rates  | (AMBER ceiling)     | without local hazard evidence  |
+--------------------------+-----------------------+---------------------+--------------------------------+
| Model C: Environment     | Open-Meteo & Solar    | Max weight: 0.20    | Deterministic solar heuristics |
|                          | Calculation           |                     | if live API times out          |
+--------------------------+-----------------------+---------------------+--------------------------------+
| Threat Fusion Engine     | Multi-model weighted  | Scaled 0.0 to 1.0   | Low coverage (< 0.30) outputs  |
|                          | aggregation           |                     | UNKNOWN status                 |
+--------------------------+-----------------------+---------------------+--------------------------------+
| Gemini 1.5 Flash         | Natural Language      | Classification only | Fallback to regex & keyword    |
| (Vertex AI / Studio)     | Incident Reports      | (Zero SOS trigger)  | taxonomy parser                |
+--------------------------+-----------------------+---------------------+--------------------------------+
```

### 2.1 The SOS Independence Invariant (Strict Air-Gap)
- Verified in [src/modules/emergency/emergency.service.ts](file:///s:/metrodemo/src/modules/emergency/emergency.service.ts).
- **Invariant**: The Emergency SOS engine can **NEVER be triggered, modified, delayed, or suppressed by an AI model output**.
- Even if the AI Threat Fusion Engine returns `score: 0.02 (GREEN)`, a manual SOS press or missed check-in deadline immediately and deterministically initiates full Red SOS dispatch.

### 2.2 Model B Capped Influence Invariant
- Verified in [src/services/threatFusion.service.ts](file:///s:/metrodemo/src/services/threatFusion.service.ts).
- Historical district-level crime statistics from NCRB 2022 are macro aggregates.
- **Invariant**: Model B alone can **NEVER elevate an area threat assessment above 0.52 (AMBER)**.
- Historical crime rates can never generate a RED danger alert on a street without active, corroborated community hazard reports or acute environmental factors.

### 2.3 Low Coverage Abstention (`UNKNOWN` Output)
- Verified in [src/services/threatFusion.service.ts](file:///s:/metrodemo/src/services/threatFusion.service.ts) and tested in `tests/phase9Validation.test.ts`.
- When assessing a remote, unmapped, or data-sparse location where available data coverage is $< 0.30$:
  - The engine **abstains from guessing**.
  - It outputs `status: 'UNKNOWN'`, `coverage: < 0.30`, and confidence flags.
  - The UI is explicitly barred from presenting a data-sparse zone as `GREEN` or `SAFE`.

---

## 3. DEMOGRAPHIC & STEREOTYPE BIAS AUDIT

- **Feature Inspection**: Inspected all features in `ThreatAssessmentFeatures`:
  - `latitude`, `longitude`, `timestamp`
  - `historicalCrimeRate` (official district rate per 100k)
  - `unlitStreetReportsCount`, `harassmentHotspotsCount`, `infrastructureIssuesCount`
  - `nearestPoliceDistanceMeters`, `nearestHospitalDistanceMeters`
  - `solarAltitudeDegrees`, `precipitationMm`
- **Audit Verification**:
  - **Zero demographic attributes**: The system does NOT ingest, store, or process demographic variables such as religion, caste, ethnicity, clothing, linguistic background, or socioeconomic class.
  - **No Neighborhood Stigmatization**: Public neighborhood danger rankings are strictly prohibited and structurally absent from the code. Assessments are individualized to real-time route corridors and environmental contexts.

---

## 4. ROUTE SAFETY DISCLAIMER ENFORCEMENT

- **Audit of Route Guidance**: Inspected [src/modules/maps/maps.service.ts](file:///s:/metrodemo/src/modules/maps/maps.service.ts).
- **Mandatory Disclaimer**: Every route comparison response returned to the client contains the immutable disclaimer:
  > *"Route observations reflect historical amenities and community reports. NIRBHAYA cannot predict sudden human behavior and never guarantees physical safety on any route. Maintain awareness and rely on Emergency SOS if you feel unsafe."*

---

## 5. GEMINI API INTEGRATION & FALLBACK AUDIT

- **Model Configured**: `gemini-1.5-flash` in [src/services/gemini.service.ts](file:///s:/metrodemo/src/services/gemini.service.ts).
- **Use Cases**:
  1. Multilingual translation of civic infrastructure reports between English, Hindi, and Marathi.
  2. Structuring unstructured conversational hazard complaints into categorized JSON schema.
- **Resilience Verification**: If the Gemini API key is missing or calls time out, the system fails over to the local deterministic keyword taxonomy parser without crashing the Express server.

---

## 6. AI SAFETY CERTIFICATION VERDICT

The AI Threat Assessment Subsystem adheres to ethical AI safety invariants:
1. Complete air-gap between AI models and deterministic SOS.
2. Capped influence of historical macro-statistics.
3. Explicit abstention (`UNKNOWN`) under data sparsity.
4. Total absence of demographic profiling.
5. Plain-language safety disclaimers.

The subsystem is **APPROVED for Controlled Pilot Evaluation (Stage B)**.
