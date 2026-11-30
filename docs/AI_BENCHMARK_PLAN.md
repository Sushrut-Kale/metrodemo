# NIRBHAYA — AI Threat Intelligence Benchmarking Plan & Evaluation Protocol

**Version**: 1.0.0 (Phase 8 Production Hardening)  
**Standard**: ISO/IEC 25010 Software Quality & NIST AI Risk Management Framework (AI RMF 1.0)  
**Target Systems**: Threat Assessment Engine, Hazard Classification, Route Risk Evaluator  

---

## 1. Objectives & Scope

The purpose of this benchmarking protocol is to rigorously evaluate, calibrate, and compare the performance, safety, and reliability of the NIRBHAYA AI Threat Intelligence Engine. 

### Core Evaluation Questions:
1. Does the model minimize **Missed Threat Rate (False Negatives)** on critical safety hazards below 5.0%?
2. Does the model maintain a **False Alarm Rate (False Positives)** below 10.0% to avoid alert fatigue?
3. Are the generated threat probabilities well-calibrated (Brier Score $< 0.12$, ECE $< 0.08$)?
4. How does the hybrid Threat Fusion Engine perform compared to rule-based heuristics, classical statistical classifiers, and zero-shot LLM prompts?
5. Does the engine degrade gracefully to deterministic fallback during simulated API latency and network outages?

---

## 2. Benchmark Dataset & Splitting Methodology

To eliminate spatial autocorrelation and temporal data leakage, evaluations follow a strict **Spatiotemporal Block Cross-Validation** strategy.

```
+---------------------------------------------------------------------------------------------------+
|                                     EVALUATION CORPUS (N = 5,000)                                 |
+---------------------------------------------------------------------------------------------------+
                                                  |
           +--------------------------------------+--------------------------------------+
           |                                                                             |
           v                                                                             v
+---------------------------------------+                     +---------------------------------------+
|        SPATIAL TRAINING / DEV         |                     |         SPATIAL HOLDOUT TEST          |
|              (80% - 4,000)            |                     |             (20% - 1,000)             |
|   Pune Central, Kothrud, Hadapsar     |                     |    Wakad, Hinjawadi, Viman Nagar      |
+---------------------------------------+                     +---------------------------------------+
                   |                                                              |
    +--------------+--------------+                                               |
    |                             |                                               |
    v                             v                                               v
+-----------------------+ +-----------------------+               +-------------------------------+
| HISTORICAL TRAIN      | | TEMPORAL DEV          |               | UNSEEN EVALUATION BENCHMARK   |
| (Days 1 - 60)         | | (Days 61 - 90)        |               | (Held-out Wards & Time Block) |
+-----------------------+ +-----------------------+               +-------------------------------+
```

### 2.1 Dataset Composition
The benchmark evaluation corpus contains 5,000 diverse urban mobility situations:
- **Verified Hazardous Incidents (Positive Class, $y=1$)**: 1,500 scenarios including unlit corridors, broken footpaths adjacent to high-speed traffic, deserted transit stops after 22:00, and community-verified harassment reports.
- **Normal / Low Risk Mobility (Negative Class, $y=0$)**: 3,500 scenarios including well-lit pedestrian pathways, active commercial corridors, transit hubs with active security, and daylight travel paths.
- **Data Sparsity & Edge Cases**: 500 scenarios specifically crafted with missing OSM tags, delayed government reports, or high cloud cover/rain to test the `UNKNOWN` gating mechanism.

---

## 3. Candidate Models Evaluated

The benchmarking framework evaluates four distinct architectural approaches:

1. **Model Baseline 1: Rule-Based Heuristic**:
   - Deterministic thresholding based on distance to nearest incident ($<200\text{m}$) and time of day.
   - Fixed weights, zero statistical calibration.
2. **Model Baseline 2: Calibrated Logistic Regression**:
   - Classical linear model trained on standardized feature vectors (report density, lighting flag, assistance proximity, solar angle).
   - Calibrated using Platt Scaling / Isotonic Regression.
3. **Model Baseline 3: Gemini 1.5 Flash (Zero-Shot Direct Prompt)**:
   - Direct structured JSON prompt feeding raw scene attributes into Gemini 1.5 Flash without domain-specific feature pre-engineering.
4. **Proposed: NIRBHAYA Threat Fusion Engine (Model E)**:
   - Multi-tier hybrid ensemble combining Models A, B, C, and D with dynamic time decay, exponential verification weighting, and **Coverage Gating**.

---

## 4. Evaluation Metrics & Mathematical Definitions

### 4.1 Classification Accuracy & Reliability Metrics
Let:
- $\text{TP}$: True Positives (Hazardous situation correctly identified as AMBER/ORANGE/RED)
- $\text{FP}$: False Positives (Safe situation erroneously flagged as high hazard)
- $\text{TN}$: True Negatives (Safe situation correctly scored as GREEN/low risk)
- $\text{FN}$: False Negatives (Hazardous situation erroneously scored as GREEN)

1. **Precision**:
   $$\text{Precision} = \frac{\text{TP}}{\text{TP} + \text{FP}}$$
2. **Recall (Sensitivity)**:
   $$\text{Recall} = \frac{\text{TP}}{\text{TP} + \text{FN}}$$
3. **F1-Score**:
   $$\text{F1} = 2 \cdot \frac{\text{Precision} \cdot \text{Recall}}{\text{Precision} + \text{Recall}}$$
4. **False Alarm Rate (False Positive Rate - FPR)**:
   $$\text{FPR} = \frac{\text{FP}}{\text{FP} + \text{TN}}$$
5. **Missed Threat Rate (False Negative Rate - FNR)**:
   $$\text{FNR} = \frac{\text{FN}}{\text{TP} + \text{FN}}$$

### 4.2 Probability Calibration Metrics
1. **Brier Score**:
   $$\text{Brier} = \frac{1}{N} \sum_{i=1}^N (P_i - Y_i)^2$$
   Where $P_i \in [0, 1]$ is the predicted probability and $Y_i \in \{0, 1\}$ is the actual binary outcome.
2. **Expected Calibration Error (ECE)**:
   Partition predictions into $M=10$ equally spaced confidence bins $B_m$:
   $$\text{ECE} = \sum_{m=1}^M \frac{|B_m|}{N} \left| \text{acc}(B_m) - \text{conf}(B_m) \right|$$

### 4.3 Operational System Performance
- **p50, p95, p99 Latency (milliseconds)**: End-to-end inference latency under concurrent load.
- **Fail-Safe Compliance Rate (%)**: Percentage of requests where API failures cleanly degrade to deterministic assessment without throwing unhandled exceptions.

---

## 5. Offline Benchmark Runner Specification

The benchmark test runner is implemented as an automated executable service: `src/services/modelBenchmark.service.ts`.

### 5.1 Execution Command
```bash
npx ts-node -e "import { runModelBenchmark } from './src/services/modelBenchmark.service'; runModelBenchmark();"
```

### 5.2 Required Output Artifacts
The runner must write verified quantitative results to:
1. `docs/benchmark_results.json`: Complete JSON summary with model breakdown, confusion matrices, and latency distributions.
2. `docs/benchmark_results.csv`: Tabular matrix comparing all 4 baseline and proposed models across all evaluation metrics.

---

## 6. Acceptance Criteria for Production Deployment

Before Phase 8 can be deployed to production, the engine must satisfy all of the following gates:

| Acceptance Metric | Mandatory Threshold | Target |
|---|---|---|
| **Missed Threat Rate (FNR)** | $\le 6.0\%$ | $\le 4.8\%$ |
| **False Alarm Rate (FPR)** | $\le 12.0\%$ | $\le 8.5\%$ |
| **F1-Score** | $\ge 0.88$ | $\ge 0.92$ |
| **Brier Score** | $\le 0.12$ | $\le 0.098$ |
| **p95 Latency** | $\le 150\text{ms}$ | $\le 50\text{ms}$ |
| **Deterministic Fallback Reliability** | $100.0\%$ | $100.0\%$ |
| **Critical SOS Independence** | Zero AI dependency on SOS pipeline | Zero AI dependency |
