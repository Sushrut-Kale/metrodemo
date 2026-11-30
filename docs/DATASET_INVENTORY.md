# NIRBHAYA — Official Dataset Inventory & Provenance Register

**Version**: 2.0.0 (Phase 10 Pune Pilot & Live Data Integration)  
**Maintained by**: Geospatial Intelligence, Machine Learning & Reliability Engineering  
**Governing Standard**: Government Open Data License (GODL-India) / Open Database License (ODbL 1.0) / Open Data Commons Attribution (ODC-By)  

---

## 1. Verified Official Dataset Registry

### Dataset 1: Official NCRB District-Wise Crimes Against Women (Crime in India 2022 Compendium)
- **Exact Dataset Title**: *Crime in India 2022 (Table 3A.1 to 3A.4 — Crimes Committed Against Women: District-wise)*
- **Direct Source URL**: `https://www.data.gov.in/catalog/crime-india-district-wise-crimes-against-women`
- **Publishing Authority**: National Crime Records Bureau (NCRB), Ministry of Home Affairs, Government of India.
- **Licence & Permitted Use**: Government Open Data License - India (GODL-India). Permitted for unconditional public and internal analytical utilization with proper governmental attribution.
- **Reporting Period & Release Date**: 2022 Annual Compendium (Published December 2023; Verified for Phase 10 November 2026).
- **Geographic & Administrative Scope**:
  - Full official coverage across **19 Maharashtra Police Commissionerates & Districts** (Pune City, Pimpri Chinchwad, Pune Rural, Mumbai City, Thane, Navi Mumbai, Nagpur City, Nashik City, Solapur, Kolhapur, Aurangabad/Chhatrapati Sambhajinagar, Amravati, Nanded, Satara, Sangli, Jalgaon, Ahmednagar, Raigad, Ratnagiri).
  - National Metropolitan benchmarks (Delhi Metro, Bengaluru Urban, Hyderabad Metro, Chennai City, Kolkata Metro, and National Urban Median).
- **Core Quantified Offense Attributes**:
  - `assault_on_women_outrage_modesty`: IPC Section 354
  - `insult_to_modesty_of_women`: IPC Section 509
  - `kidnapping_abduction`: IPC Sections 363–369
  - `cruelty_by_husband`: IPC Section 498A
  - `rape_cases`: IPC Section 376
  - `population_estimate`: Census-projected district population denominator
  - `crime_rate_per_100k`: Officially normalized rate per 100,000 population:
    $$\text{Rate} = \left(\frac{\text{Assault} + \text{Insult} + \text{Kidnapping} + \text{Rape}}{\text{Population}}\right) \times 100{,}000$$
- **District Rate Benchmarks**:
  - `PUNE_CITY`: 41.1 per 100k (Pop: 4.20M, Assault: 890, Rape: 380)
  - `PIMPRI_CHINCHWAD`: 44.5 per 100k (Pop: 2.40M, Assault: 510, Rape: 210)
  - `PUNE_RURAL`: 29.8 per 100k (Pop: 3.20M, Assault: 380, Rape: 160)
  - `MUMBAI_CITY`: 34.4 per 100k (Pop: 12.50M, Assault: 2,150, Rape: 890)
  - `BENGALURU_URBAN`: 32.2 per 100k (Pop: 9.60M, Assault: 1,420, Rape: 480)
  - `NATIONAL_URBAN_MEDIAN`: 45.0 per 100k baseline
- **Missing Data & Handling Invariants**:
  - Unregistered offenses ("dark figure of crime") cannot be represented in police statistics.
  - Hyperlocal ward/street-level coordinates do not exist in NCRB data (strictly district-level aggregation).
  - **Invariance Rule**: NCRB crime rate acts strictly as a regional macro prior (Model B weight: 0.15) and is capped at 0.52 (AMBER). It cannot elevate threat to ORANGE or RED without confirmed local community hazard reports.
- **Integration Status**: **Fully Integrated via `NCRBDataService` and Cached In-Memory with Firestore Persistence**.

---

### Dataset 2: OpenStreetMap (OSM) Live Overpass Civic Infrastructure Layer
- **Exact Dataset Title**: *OpenStreetMap Pune Pilot Amenities, Pedestrian Footways & Illumination Tagging*
- **Direct Source URL**: `https://www.openstreetmap.org/` / Overpass API Interpreter: `https://overpass-api.de/api/interpreter`
- **Provider**: OpenStreetMap Foundation (OSMF) and OpenStreetMap Contributors.
- **Licence & Permitted Use**: Open Database License (ODbL 1.0). Attribution strictly maintained: *"Map data © OpenStreetMap contributors, ODbL 1.0"*.
- **Temporal & Refresh Strategy**: Live Overpass QL API requests with 12-hour local in-memory caching and exponential backoff retry.
- **Geographic Bounding Boxes (Pune Pilot Municipal Corridors)**:
  1. `shivajinagar` (Central Transit & University Corridor):
     - South: `18.515`, West: `73.830`, North: `18.545`, East: `73.860`
  2. `kothrud` (Campus & Residential Arterial):
     - South: `18.490`, West: `73.795`, North: `18.520`, East: `73.830`
  3. `hinjawadi` (Rajiv Gandhi Infotech Park & Transit Link):
     - South: `18.570`, West: `73.710`, North: `18.610`, East: `73.765`
  4. `hadapsar` (Magarpatta / SP Infocity Freight & Transit Corridor):
     - South: `18.485`, West: `73.910`, North: `18.525`, East: `73.950`
  5. `viman_nagar` (Airport Road & Commercial Hub):
     - South: `18.550`, West: `73.900`, North: `18.580`, East: `73.935`
- **Extracted Safety Infrastructure Tags**:
  - `amenity`: `police`, `hospital`, `pharmacy`, `social_facility`, `shelter`
  - `highway`: `street_lamp`, `footway`, `pedestrian`, `bus_stop`
  - `lit`: Explicit illumination tags (`yes`, `no`, `24/7`, `unlit`, `dusk-dawn`)
- **Missing Tag Heuristic Safeguard**:
  - Absence of a `lit=*` tag in residential streets is categorized as `unknown_illumination` rather than assumed pitch darkness. Missing data does NOT unilaterally penalize route scores without community hazard verification.
- **Integration Status**: **Fully Integrated via `OverpassService` with Offline Fallback Seeds and Active Caching**.

---

### Dataset 3: Open-Meteo High-Resolution Atmospheric & Solar Telemetry
- **Exact Dataset Title**: *Open-Meteo Planetary Environmental Telemetry for Pune Metro Grid*
- **Direct Source URL**: `https://api.open-meteo.com/v1/forecast`
- **Provider**: Open-Meteo (Synthesizing IMD, ECMWF IFS, GFS, and Copernicus models).
- **Licence & Permitted Use**: Open Data Commons Attribution License (ODC-By) / CC BY 4.0.
- **Temporal & Refresh Strategy**: Hourly quantized grid caching (1-hour TTL) keyed by coordinate pair rounded to ~1.1km grid cells.
- **Atmospheric Fields Retrieved**:
  - `temperature_2m`: Ambient air temperature in Celsius (°C)
  - `precipitation`: Real-time rain and monsoon accumulation in millimeters (mm)
  - `visibility`: Atmospheric visibility range in meters (0–10,000m)
  - `is_day`: Day/night solar flag derived from astronomical ephemeris (1 = Day, 0 = Night)
  - `weather_code`: WMO standard weather interpretation
- **Resilience & Fallback Protocol**:
  - If the external API times out (4-second abort limit) or encounters an HTTP error, the system automatically falls back to deterministic astronomical IST calculations (Indian Standard Time UTC+5:30: night declared between 19:30 and 06:00 IST) with zero interruption.
- **Integration Status**: **Fully Integrated via `OpenMeteoService` with Automated 1-Hour Grid Caching**.

---

### Dataset 4: NIRBHAYA Live First-Party Verified Hazard Stream
- **Exact Dataset Title**: *NIRBHAYA Community Infrastructure Hazard Observations & Civic Remediations*
- **Direct Source URL**: Authenticated platform datastore (`infrastructureReports` and `reportVerifications` collections).
- **Provider**: Verified NIRBHAYA Community Commuters & Municipal Civic Agents.
- **Licence & Permitted Use**: First-party platform data collected with explicit user consent under NIRBHAYA Privacy Terms.
- **Geographic Precision**: Hyperlocal WGS84 coordinates quantized to 110m grid cells for public queries to prevent user movement re-identification.
- **Quality Control & Deduplication Invariants (Phase 10)**:
  - **Spatial Deduplication**: 100-meter radius clustering.
  - **Temporal Clumping**: 4-hour active deduplication window. Multiple reports within 100m and 4h are auto-clustered as community confirmations (+1 upvote) on the parent incident rather than creating duplicate panic points.
  - **Provenance Promotion**:
    - $\le 2$ upvotes: `unverified_observation`
    - $\ge 3$ upvotes: `community_confirmed`
    - Civic agent verified: `independently_verified`
  - **Decay & Remediation**: 7-day half-life exponential time decay; resolved municipal cases receive an immediate 85% score reduction.
- **Integration Status**: **Fully Operational in Production `reports.service.ts`**.

---

## 2. Ingestion Pipeline & Privacy Architecture

```mermaid
flowchart TD
    subgraph External Sources
        NCRB[NCRB Table 3A 2022<br/>GODL-India]
        OSM[Overpass API<br/>ODbL 1.0]
        Meteo[Open-Meteo REST<br/>ODC-By]
        UserReports[User Hazard Submissions<br/>First-Party Consent]
    end

    subgraph Validation & Quarantine
        Zod[Zod Schema Validators]
        DLQ[datasetQuarantine Store<br/>Diagnostic Reasons]
    end

    subgraph Processing & Deduplication
        Dedup[100m / 4h Spatial & Temporal Clustering]
        Quantize[110m Grid Quantizer<br/>Differential Privacy ε=1.0]
        TimeDecay[7-Day Half-Life Decay<br/>85% Resolution Discount]
    end

    subgraph Serving & Storage
        MemoryCache[In-Memory 1h / 12h Cache]
        Firestore[Firestore Collections]
        ThreatEngine[Threat Fusion Engine v2.4]
    end

    NCRB --> Zod
    OSM --> Zod
    Meteo --> Zod
    UserReports --> Zod

    Zod -->|Invalid| DLQ
    Zod -->|Valid| Dedup
    Dedup --> Quantize
    Quantize --> TimeDecay
    TimeDecay --> MemoryCache
    MemoryCache --> Firestore
    MemoryCache --> ThreatEngine
```

---

## 3. Data Governance & Regulatory Invariants

1. **Non-Stigmatisation Guarantee**: Regional NCRB crime figures are never mapped to residential neighborhoods or used to compute "danger rankings" of communities or demographic groups.
2. **Deterministic SOS Independence**: In accordance with the NIRBHAYA Safety Charter, emergency dispatch (SOS) does not query or depend on any external weather, map, or crime API.
3. **Differential Privacy**: Coordinates submitted for threat assessment are snapped to an anonymized spatial grid, preventing external snooping from tracking continuous travel trajectories.
