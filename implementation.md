# Implementation notes

## What ships

- Standalone Express sandbox and browser dashboard. The editable civic report flows through submission, review, confirmation, assignment, corrective evidence and independent verification.
- Consent-scoped sandbox journeys with manual check-ins, simulated offline states, alert acknowledgement and a private synthetic note.
- React/Vite public and account screens. The separate Firebase-backed workspace includes community, trusted contacts and location tools. Case studies and sandbox fixtures use synthetic data.
- Optional server-side Gemini drafting using runtime validation, image re-encoding and manual fallback. Emergency and route state changes remain deterministic.
- A public evaluation page, HTTP evidence endpoints, root-level discovery guides and machine-readable feature and run registries.

## Where to make changes

| Change | Start here |
| --- | --- |
| Sandbox transitions and APIs | [Workspace state](src/prototype/workspace.ts) and [routes](src/prototype/routes.ts) |
| Standalone browser experience | [Dashboard modules](frontend/dashboard) and [HTML assets](public/prototype) |
| React screens and localization | [React source](frontend/web/src) and [translation catalog](frontend/web/src/lib/i18n.ts) |
| Firebase-backed integrations | [Express app](src/app.ts), [domain modules](src/modules) and [Security Rules](firestore.rules) |
| Evidence and discovery | [Feature registry](FEATURES.json), [run evidence](EVALUATION.json), [Vite discovery plugin](frontend/web/discoverability.ts) and [crawler guide](ROBOT.md) |

After an API schema change, run `npm run generate:api`. After changing feature registry display fields, run `npm run generate:docs`. Update verification status from actual runs. [API and routes](API_AND_ROUTES.md) · [Testing and QA](TESTING_AND_QA.md) · [Implementation boundaries](docs/LIMITATIONS.md)
