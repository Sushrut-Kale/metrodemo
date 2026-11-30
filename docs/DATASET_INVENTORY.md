# NIRBHAYA — Official Dataset Inventory & Provenance Register

**Version**: 1.0.0 (Phase 8 Production Hardening)  
**Maintained by**: Geospatial Intelligence & Data Engineering Team  
**Governing Standard**: Government Open Data License (GODL-India) / Open Database License (ODbL)  

---

## 1. Verified Dataset Registry

### Dataset 1: NCRB District-Wise Crimes Against Women (Crime in India Compendium)
- **Exact Dataset Name**: District-wise Crimes Committed Against Women under IPC & SLL
- **Direct Source URL**: https://www.data.gov.in/catalog/crime-india-district-wise-crimes-against-women
- **Provider**: National Crime Records Bureau (NCRB), Ministry of Home Affairs, Government of India.
- **Access Method**: REST API / Direct CSV Download via Open Government Data (data.gov.in).
- **Licence & Permitted Use**: Government Open Data License - India (GODL-India). Free, worldwide, royalty-free commercial and non-commercial reuse with attribution.
- **Last Updated Date**: 2023 (Official 2022 Annual Release).
- **Geographic Coverage**: India (36 States/UTs, 700+ Police Districts, 53 Mega Cities).
- **Temporal Coverage**: 2001 – 2022 (Annual reports).
- **Available Fields**:
  - `state_ut`: State or Union Territory name
  - `district`: Administrative or Police District name
  - `year`: Reporting calendar year
  - `assault_on_women_outrage_modesty`: Section 354 IPC counts
  - `insult_to_modesty_of_women`: Section 509 IPC counts
  - `kidnapping_abduction`: Section 363-369 IPC counts
  - `cruelty_by_husband`: Section 498A IPC counts
  - `rape_cases`: Section 376 IPC counts
- **Missing Data**:
  - Unregistered offenses (dark figure of crime).
  - Hyper-local block/street-level coordinates are absent (data is strictly aggregated at district level).
- **Known Bias & Limitations**:
  - Severe reporting variability: Higher counts often correlate with higher willingness of local police to register FIRs rather than absolute danger.
  - Substantial time lag (12 to 24 months).
- **Intended Model Feature**: Background Regional Baseline in Model B.
- **Integration Status**: **Integrated (Offline Baseline & Ingestion Pipeline)**.

---

### Dataset 2: OpenStreetMap (OSM) Civic Safety & Infrastructure Layer
- **Exact Dataset Name**: OpenStreetMap India Civic Amenities & Pedestrian Highway Data
- **Direct Source URL**: https://www.openstreetmap.org/ / https://overpass-turbo.eu/
- **Provider**: OpenStreetMap Foundation (OSMF) and Global Mapping Community.
- **Access Method**: Overpass API (`https://overpass-api.de/api/interpreter`) via structured Overpass QL queries.
- **Licence & Permitted Use**: Open Database License (ODbL) 1.0. Attribution required: *"© OpenStreetMap contributors"*.
- **Last Updated Date**: Continuous live community edits (ingested periodically).
- **Geographic Coverage**: High-density metro corridors (focus on Pune, Mumbai, Bengaluru, Delhi).
- **Temporal Coverage**: Real-time snapshot.
- **Available Fields**:
  - `osm_id`: Unique feature identifier
  - `type`: Node, Way, or Relation
  - `amenity`: `police`, `hospital`, `pharmacy`, `shelter`, `social_facility`
  - `highway`: `street_lamp`, `footway`, `pedestrian`, `bus_stop`
  - `lit`: Tag indicating whether a road or path is illuminated (`yes`, `no`, `24/7`, `unlit`)
  - `sidewalk`: Availability of pedestrian sidewalks (`both`, `left`, `right`, `none`)
  - `lat`, `lon`: High-precision WGS84 geographic coordinates
- **Missing Data**:
  - Lighting tags (`lit=*`) are sparsely populated in non-arterial residential lanes. Absence of tag does NOT prove absence of streetlights.
- **Known Bias & Limitations**:
  - Higher contributor activity in central commercial hubs compared to informal settlements.
- **Intended Model Feature**: Mapped assistance points density, pedestrian footpath connectivity, and lighting in Model A & Model C.
- **Integration Status**: **Integrated via Overpass Ingestion Service**.

---

### Dataset 3: NIRBHAYA Community Infrastructure & Hazard Reports
- **Exact Dataset Name**: NIRBHAYA Verified Public Infrastructure Hazard Stream
- **Direct Source URL**: First-party authenticated platform datastore (`firestore.rules` protected).
- **Provider**: NIRBHAYA Mobile & Web Community Members (Verified Users).
- **Access Method**: Firestore Live Subscriptions / Cloud Functions Internal API.
- **Licence & Permitted Use**: Proprietary first-party platform data collected with explicit user consent under NIRBHAYA Privacy Terms.
- **Last Updated Date**: Real-time streaming.
- **Geographic Coverage**: Hyper-local GPS coordinates (exact point radius ~10m).
- **Temporal Coverage**: 2026 onwards (continuous rolling 90-day retention).
- **Available Fields**:
  - `id`: Report document UUID
  - `issueType`: `broken_streetlight`, `dark_stretch`, `harassment_hotspot`, `broken_footpath`, `inaccessible_transit`, `deserted_underpass`
  - `coordinates`: WGS84 `GeoPoint(lat, lon)`
  - `verificationUpvotes`: Number of community members confirming the issue
  - `verificationDownvotes`: Number of community members disputing the issue
  - `civicStatus`: `submitted`, `acknowledged`, `in_progress`, `resolved`
  - `createdAt`, `updatedAt`: Firestore timestamps
- **Missing Data**:
  - New urban areas have lower report volume until localized community adoption increases.
- **Known Bias & Limitations**:
  - Subject to confirmation bias; mitigated through multi-user upvote verification and civic officer resolution checks.
- **Intended Model Feature**: Core real-time hazard score in Model A.
- **Integration Status**: **Fully Integrated & Tested**.

---

### Dataset 4: Open-Meteo & India Meteorological Department (IMD) Atmospheric Context
- **Exact Dataset Name**: Open-Meteo High-Resolution Atmospheric & Visibility Stream
- **Direct Source URL**: https://open-meteo.com/en/docs
- **Provider**: Open-Meteo (aggregating IMD, ECMWF, GFS meteorological models).
- **Access Method**: REST API (`https://api.open-meteo.com/v1/forecast`).
- **Licence & Permitted Use**: Open Data Commons Attribution License (ODC-By) / CC BY 4.0.
- **Last Updated Date**: Hourly rolling update.
- **Geographic Coverage**: Global, including sub-kilometer precision across Indian cities.
- **Temporal Coverage**: Current weather + 24-hour forecast.
- **Available Fields**:
  - `precipitation`: Current rain/monsoon accumulation in mm
  - `weather_code`: WMO weather codes (fog, storm, heavy downpour)
  - `visibility`: Atmospheric visibility in meters
  - `is_day`: Indicator for daylight vs darkness
- **Missing Data**:
  - Localized micro-flooding in specific low-lying culverts or underpasses.
- **Known Bias & Limitations**:
  - Grid-based meteorological forecasts cannot observe indoor or covered walkway conditions.
- **Intended Model Feature**: Environmental Context modifier (heavy monsoon / zero visibility increases risk of broken footpath falls and underpass waterlogging).
- **Integration Status**: **Integrated via Environmental Context Service**.

---

## 2. Ingestion Pipeline & Quality Control Architecture

```mermaid
flowchart TD
  RawData[Raw Inbound Dataset / API] --> SchemaValidator[Schema Validator Zod]
  SchemaValidator -->|Invalid| Quarantine[Quarantine Collection / DLQ]
  SchemaValidator -->|Valid| Deduplicator[Deduplication & Spatial Hashing]
  Deduplicator --> TemporalNormalizer[ISO8601 & UTC Timestamp Normalizer]
  TemporalNormalizer --> SpatialProjector[WGS84 Coordinate Precision Normalizer]
  SpatialProjector --> Anonymizer[PII Stripper & Differential Privacy Grid]
  Anonymizer --> FirestoreLive[Operational Firestore Store]
  Anonymizer --> BigQueryAnalytics[Anonymized Analytics Sink]
```

### Quarantine Policy
Any record with unparseable coordinates (e.g. `lat < -90` or `lon > 180`), future-dated timestamps, missing mandatory source identifiers, or schema validation failures is quarantined in `datasetQuarantine` with error metadata, preventing corrupted inputs from poisoning model inference.
