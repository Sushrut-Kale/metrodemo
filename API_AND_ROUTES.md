# API and routes

Nirbhaya serves a civic sandbox and a separate Firebase-backed application. Choose the contract that matches the entry point.

| Entry point | Address | Role |
| --- | --- | --- |
| Standalone Express server | [localhost:8080/prototype](http://localhost:8080/prototype) | Civic reports, synthetic roles and journey simulation |
| React web app | [localhost:5173/demo](http://localhost:5173/demo) | React sandbox using the prototype API |
| React account workspace | [localhost:5173/login](http://localhost:5173/login) | Firebase sign-in and prior-work dashboard |
| Evaluation | `/evaluation` | Public evidence and feature status |

## Sandbox API

The base path is `/api/prototype`. Open a workspace with `GET /state` first and retain the returned cookie. Requests with a body use JSON and mutations are subject to the selected synthetic actor's permissions. Cross-site API requests are rejected.

| Method | Path relative to the base | Purpose |
| --- | --- | --- |
| GET | `/state` | Open or retrieve a workspace and its role-scoped view |
| POST | `/actor`, `/reset` | Switch roles or clear synthetic records |
| POST | `/draft` | Request an editable civic draft from the optional Gemini adapter |
| POST | `/reports` | Submit the reviewed civic observation |
| POST | `/reports/:id/action` | Review, confirm, assign, resolve or verify a report as permitted |
| DELETE | `/reports/:id` | Delete a report under the commuter's control |
| POST | `/simulate-report-expiry` | Advance the synthetic evidence clock |
| POST | `/journey`, `/journey/action` | Start a journey and exercise consent, check-ins, simulated alerts and acknowledgement |
| POST, DELETE | `/private-note` | Save or remove the commuter's private synthetic note |

`GET /api/health` checks the sandbox process. `GET /api/ready` checks its datastore. The server exposes an allowlisted evidence bundle at `/evidence/:file`. [Sandbox OpenAPI](docs/prototype.openapi.json) · [Route implementation](src/prototype/routes.ts)

## Firebase-backed API

The legacy base path is `/api/v1`. Protected operations require a Firebase ID token. User, safety, community and institutional routes have operation-specific authorization and response schemas. [Firebase API OpenAPI](docs/openapi.json) · [Application entry point](src/app.ts) · [Frontend integration](docs/FRONTEND_INTEGRATION_GUIDE.md)

## Public documentation

`/llms.txt`, `/llms-full.txt`, `/robot.md`, `/robots.txt` and `/evidence-summary.md` are public documentation endpoints. `/sitemap.xml` uses a configured canonical HTTPS origin. [Crawler guide](ROBOT.md)
