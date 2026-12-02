# Features matrix

The table maps the main demo capabilities to the canonical register. Status reflects recorded evidence and the environment in which each feature was exercised.

| Capability | Status | Evidence and boundary |
| --- | --- | --- |
| Civic intake, review, assignment and independent closure | Verified sandbox | Follow the sample footpath report through five roles in the [demo](docs/DEMO.md). Civic action is synthetic |
| Route observations, expiry and deletion | Verified sandbox | Choose lighting or step-free preferences and compare reviewed, expired and missing evidence. The standalone sandbox uses illustrative segments |
| English, Marathi and Hindi report input | Verified input path | The browser suite exercises Marathi input. Full interface localization and provider translation quality remain separately scoped |
| Gemini civic draft | Configuration required | Mocked adapter tests cover text, media, schema validation and fallback. [AI evaluation](docs/AI_EVALUATION.md) records live provider status |
| Yellow Ping, Red SOS and journey continuity | Sandbox simulation | Consent, missed check-in, escalation and acknowledgement are exercised with fictional contacts. The separate React site also offers device dialer and SMS-draft handoffs |
| Nearby places and location | React workspace | The browser checks exercise an explicit permission action and synthetic position updates. Location and sample listings do not establish live route safety |
| Firebase sign-in and community | Partial | Browser checks exercise emulator sign-in, community creation and event scheduling. See the registry for post, comment and voting scope. Live Google setup and some abuse controls remain pending |
| Aadhaar, carrier, police and voice-provider integration | Approval required or planned | Verification is gated and the voice room is simulated. No live integration is demonstrated |
| Evaluation and crawler files | Verified locally | Read the feature and evidence pages and check deployment-origin behavior. Public availability depends on deployment |

Use [FEATURES.json](FEATURES.json) for capability IDs, implementation paths, exact status, tests and limitations. See [EVALUATION.json](EVALUATION.json) for run provenance and [known limitations](docs/LIMITATIONS.md) for pending work.
