# NIRBHAYA — Explainable Risk Assessment & Safety Communication Guide

**Version**: 1.0.0 (Phase 8 Production Hardening)  
**Audience**: Frontend Developers, Product Designers, Community Moderators, Safety Engineers  

---

## 1. Core Principles of Safety Communication

Safety intelligence for personal mobility is sensitive. Poorly designed alert systems cause panic, alarm fatigue, and neighborhood stigmatization. The NIRBHAYA engine adheres to four foundational communication principles:

1. **Objective Condition Observations, Not Danger Judgments**:
   - *Bad*: "This area is unsafe and dangerous."
   - *Good*: "Limited street lighting reported on this 300m stretch. 2 verified community reports in the last 48 hours."
2. **Never Guarantee Safety**:
   - The engine **never states that an area, route, or street is "safe" or "guaranteed safe"**. Even `GREEN` indicates favorable environmental indicators (good lighting, open assistance points), never immunity from harm.
3. **Actionable Guidance with Every Warning**:
   - Alerts must never leave a user paralyzed with fear. Every non-green assessment must suggest a concrete, constructive action (e.g., share journey session, take well-lit main avenue, activate 1-tap check-in timer).
4. **Transparency & Explainability**:
   - Users are shown the top factors influencing the score. Every factor displays its relative weight and data source.

---

## 2. Threat Levels and User-Facing Guidance

The engine assigns one of five distinct threat levels:

### 2.1 GREEN (Favorable Environmental Indicators)
- **Score Range**: $0.00 - 0.25$
- **System Description**: Well-lit corridors, active transit, dense emergency assistance points (within 1km), zero unverified or active hazard reports.
- **User-Facing Title**: "Normal Mobility Conditions"
- **User-Facing Advice**: "Active commercial area with verified lighting. Emergency assistance remains 1 tap away."
- **Recommended Action**: Standard mobility; keep standard battery & device connectivity active.

### 2.2 AMBER (Mild Caution / Observational Advisory)
- **Score Range**: $0.26 - 0.55$
- **System Description**: Single unverified lighting complaint, isolated broken footpath, or travel after 22:00 in low-traffic residential sectors.
- **User-Facing Title**: "Caution Advised — Reduced Visibility / Light Footfall"
- **User-Facing Advice**: "Parts of this stretch have reported dim lighting or low pedestrian traffic. Stay observant of your surroundings."
- **Recommended Action**: Enable scheduled check-in timer; keep phone easily accessible.

### 2.3 ORANGE (Elevated Concern / Infrastructure Impairment)
- **Score Range**: $0.56 - 0.85$
- **System Description**: Multiple community-verified reports of broken streetlights, deserted underpasses, or persistent harassment complaints.
- **User-Facing Title**: "Elevated Caution — Multiple Verified Community Reports"
- **User-Facing Advice**: "2 verified reports of dark stretches and broken footpaths along this corridor. Assistance facilities are > 2km away."
- **Recommended Action**: Consider taking the main illuminated avenue; share live journey session with your trusted circle.

### 2.4 RED (Urgent Critical Hazard)
- **Score Range**: $0.86 - 1.00$
- **System Description**: Active emergency incident in progress, recently confirmed harassment hotspot (< 2 hours), or urgent public safety disruption.
- **User-Facing Title**: "Urgent Safety Alert — Immediate Attention Required"
- **User-Facing Advice**: "Recent verified safety disruption reported near this exact location within the last 60 minutes."
- **Recommended Action**: Direct 1-tap call to National Helpline 112 / Women Helpline 181. Discontinue foot travel along this segment; seek nearby public shelter.

### 2.5 UNKNOWN (Insufficient / Stale Data)
- **Score Range**: N/A (`coverage < 0.30`)
- **System Description**: Sparsely mapped road network, no community hazard reports in past 90 days, or unavailable telemetry.
- **User-Facing Title**: "Limited Local Data Available"
- **User-Facing Advice**: "NIRBHAYA has insufficient community reports for this specific stretch. Lack of reported issues does not guarantee safety."
- **Recommended Action**: Exercise standard caution; rely on well-illuminated public thoroughfares.

---

## 3. Factor Contribution Breakdown

Every assessment response includes an explainable factors breakdown:

```json
{
  "threatLevel": "ORANGE",
  "threatScore": 0.68,
  "dataCoverage": 0.85,
  "topContributingFactors": [
    {
      "factor": "active_hazard_reports",
      "impactPercentage": 45,
      "description": "2 community-verified reports of broken lighting in the past 48 hours."
    },
    {
      "factor": "assistance_distance",
      "impactPercentage": 30,
      "description": "Nearest open assistance center (Police Station) is 2.4km away."
    },
    {
      "factor": "time_of_day_risk",
      "impactPercentage": 15,
      "description": "Late evening travel window (23:15) with low ambient visibility."
    },
    {
      "factor": "historical_baseline",
      "impactPercentage": 10,
      "description": "District historical crime context baseline."
    }
  ],
  "disclaimer": "Advisory only. Conditions can change rapidly. NIRBHAYA never guarantees that any route is 100% safe."
}
```

---

## 4. Multilingual Notification & Explanation Templates

The engine provides localization in English (`en`), Hindi (`hi`), and Marathi (`mr`).

### 4.1 English (`en`)
- **GREEN**: "Normal mobility conditions. Verified street lighting and nearby assistance available."
- **AMBER**: "Caution: Dim street lighting or low footfall observed on this stretch. Stay aware."
- **ORANGE**: "Elevated concern: Verified community reports of dark stretches ahead. Consider main illuminated road."
- **RED**: "Urgent Safety Alert: Active safety hazard reported nearby. 112 emergency assistance is 1 tap away."
- **UNKNOWN**: "Limited community data available for this area. Exercise standard personal caution."

### 4.2 Hindi (`hi`)
- **GREEN**: "सामान्य आवागमन स्थिति। सत्यापित स्ट्रीट लाइटिंग और निकटवर्ती सहायता केंद्र उपलब्ध हैं।"
- **AMBER**: "सावधानी बरतें: इस मार्ग पर कम रोशनी या कम आवाजाही देखी गई है। सतर्क रहें।"
- **ORANGE**: "विशेष सावधानी: आगे अंधेरे मार्ग की सत्यापित शिकायतें हैं। मुख्य रोशन मार्ग चुनने पर विचार करें।"
- **RED**: "आपातकालीन सुरक्षा चेतावनी: निकट ही सुरक्षा संबंधी सूचना मिली है। आपातकालीन सहायता (112) एक टैप में उपलब्ध है।"
- **UNKNOWN**: "इस क्षेत्र के लिए पर्याप्त स्थानीय डेटा उपलब्ध नहीं है। कृपया सामान्य सावधानी बरतें।"

### 4.3 Marathi (`mr`)
- **GREEN**: "सामान्य सुरक्षित प्रवासाची स्थिती. खात्रीशीर पथदिवे आणि जवळ मदत केंद्र उपलब्ध आहेत."
- **AMBER**: "सावधगिरी बाळगा: या रस्त्यावर कमी प्रकाश किंवा कमी गर्दी आढळली आहे. दक्ष राहा."
- **ORANGE**: "विशेष खबरदारी: पुढे अंधारी जागा असल्याची नागरिकांची नोंद आहे. मुख्य प्रकाशमान मार्गाचा वापर करा."
- **RED**: "तातडीचा सुरक्षा इशारा: जवळच तातडीची घटना घडल्याची नोंद आहे. आपत्कालीन मदत (112) एका क्लिकवर उपलब्ध आहे."
- **UNKNOWN**: "या परिसरासाठी अपूर्ण स्थानिक माहिती उपलब्ध आहे. कृपया सामान्य काळजी घ्या."

---

## 5. Mandatory Disclaimer Standard

Every client rendering of an assessment or route recommendation must display the following standardized footer:

> ⚠️ **NIRBHAYA Advisory**: *Assessments are generated based on crowdsourced reports, civic records, and open geospatial data. Conditions can change rapidly. NIRBHAYA does not guarantee that any area or route is safe. Always trust your intuition, stay in well-lit public areas, and trigger 1-tap SOS in an emergency.*
