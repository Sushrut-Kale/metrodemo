# Architecture

Nirbhaya separates its reproducible civic sandbox from the prior-work application. Each uses its own authorization and data contracts.

| Component | Responsibility |
| --- | --- |
| [Standalone server](src/prototype/server.ts) and [routes](src/prototype/routes.ts) | Serve the synthetic workspace, workspace cookie and allowlisted evidence |
| [Workspace state](src/prototype/workspace.ts) and [storage](src/prototype/store.ts) | Enforce report and journey transitions. Store data in memory by default or use transactions in a dedicated Firestore project |
| [Gemini adapter](src/prototype/gemini.ts) | Re-encode optional media, request a bounded structured draft and validate the result |
| [Standalone browser dashboard](frontend/dashboard/workspace.mjs) | Present role-scoped reporting, route observations and simulated journey controls |
| [React web app](frontend/web/src) | Present the public site, civic sandbox and separate authenticated product screens |
| [Firebase application](src/app.ts) | Serve the prior-work `/api/v1` contracts and apply authentication and authorization |
| [Evidence](PROJECT_MANIFEST.json) | Describe the project, feature scope and verification outputs |

## Data flow

1. A commuter enters a civic observation. An optional Gemini draft returns to the commuter for review.
2. The sandbox API validates the submitted fields and actor permissions. The state machine records each accepted transition.
3. A separate reviewer approves the report, a neighbour confirms it, a ward officer records corrective evidence, and an independent reviewer verifies closure.
4. Route observations use eligible, current evidence. Missing and expired observations are shown as unknown.

Journey controls use deterministic consent and state transitions. They run without an AI provider. The evaluation page reads checked-in feature and run evidence. [Detailed architecture](docs/ARCHITECTURE.md) · [Deployment targets](docs/DEPLOYMENT.md) · [Known limitations](docs/LIMITATIONS.md)
