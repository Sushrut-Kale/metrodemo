# <img src="public/assets/nirbhaya.svg" width="32" alt=""> Nirbhaya

**Freedom in Every Step.** Nirbhaya is a Pune Metro mobility prototype for reporting infrastructure barriers and seeing what happened next. It serves women and gender-diverse commuters, riders who need step-free access, and civic teams that need a reviewable record of corrective action.

**[Demo walkthrough](docs/DEMO.md)** · **[Architecture](ARCHITECTURE.md)** · **[Features matrix](FEATURES_MATRIX.md)** · **[Test evidence](EVALUATION.json)**

Start with the [evaluation brief](frontend/web/public/evidence-summary.md), [project index](llms.txt) or [full text guide](llms-full.txt).

## The workflow

A commuter uploads a sample image and describes a barrier in English, Marathi or Hindi. When configured, Gemini drafts a structured observation for review. The commuter can also enter it manually. A reviewer approves the observation, another commuter confirms it, and a synthetic ward officer records an action. A separate reviewer verifies the closure and the route observation changes. Lighting and step-free preferences affect the observations shown. Missing or expired evidence is marked unknown.

The synthetic sandbox includes a private note, report deletion, manual check-ins, consent controls, and simulated Yellow Ping and Red SOS. All accounts and dispatch events are fictional. Voice assistance is planned. The legacy transcription endpoint returns a scripted result labelled as simulated. [Known limitations](docs/LIMITATIONS.md)

## Quick start

Use Node.js 24.12 or later and npm for development and the Firebase test tools. The isolated sandbox can run locally without external credentials.

```sh
npm ci
npm run build
npm run start:prototype
```

Open <http://localhost:8080/dashboard> and <http://localhost:8080/evaluation>. Select New report, load the sample and submit it in manual mode. To run the React site, legacy API, and local Firebase emulators together, use Java 21+ and run:

```sh
npm --prefix frontend/web ci
npm run dev
```

Open <http://localhost:5173/>. The React site includes the synthetic workspace at `/demo`. Use the **Demo Commuter** and **Demo Civic Officer** buttons on `/login` for the separate Firebase-backed product. The legacy API and PWA can also start with `npm start`.

| Configuration | Purpose |
| --- | --- |
| `PORT` | HTTP listener. Defaults to 8080. |
| `GEMINI_API_KEY` and `PROTOTYPE_GEMINI_MODEL` | Enable server-side civic draft generation. Use a model ID available to your Gemini account. |
| `PROTOTYPE_FIRESTORE_PROJECT` | Optional dedicated sandbox Firestore project using Application Default Credentials. Defaults to process memory. |
| `PUBLIC_BASE_URL` | Verified HTTPS origin for sitemap and documentation index URLs. |
| `NODE_ENV` | Use production mode for HTTPS deployment. It sets the sandbox cookie’s Secure attribute. |

Copy [.env.example](.env.example) to `.env` for local configuration. The isolated prototype creates empty workspaces on first request. Sample data are loaded on demand. For Firestore Emulator setup and production TTL, see [Deployment](docs/DEPLOYMENT.md). The full prior-work Firestore schema uses indexes and Security Rules in the repository.

## Verify

```sh
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
npm run test:accessibility
npm run test:security
npm run test:performance
npm run eval:ai
npm run verify:docs
```

The Firebase policy suite requires Java 21+ and runs a synthetic Firestore and Storage project. The model run reports blocked when credentials are absent. Test reports and browser screenshots are generated locally or published as CI artifacts. [Testing and evidence](docs/TESTING.md)

## Deployment paths

This repository supports three distinct deployment targets without modifying backend architecture:

1. **Frontend only on Vercel (`frontend/web`):** Deploy the React 19 + Vite SPA (`frontend/web/dist`) using Root Directory `frontend/web` and [frontend/web/vercel.json](frontend/web/vercel.json). Requires `VITE_API_BASE_URL` and public `VITE_FIREBASE_*` config for live backend/auth features. See [Vercel deployment guide](docs/VERCEL_DEPLOYMENT_GUIDE.md).
2. **Public sandbox container on Cloud Run (`src/prototype/server.js`):** Build and deploy the isolated prototype container using [Dockerfile](Dockerfile). See [Cloud Run deployment](docs/DEPLOYMENT.md).
3. **Full Firebase backend + legacy PWA (`src/index.ts`, `firestore.rules`, `storage.rules`, `public/`):** Deploy Cloud Functions Gen 2 (`asia-south1`), Security Rules, and Firebase Hosting via [firebase.json](firebase.json). See [Staging deployment guide](docs/STAGING_DEPLOYMENT_GUIDE.md).

## Engineering

The project-local [design and animation skills](.agents/README.md) support the React site. The React 19 + Vite SPA (`frontend/web`) and legacy static assets (`public/`) talk to the TypeScript/Express API (`src/app.ts`, `src/index.ts`). The public prototype container (`src/prototype/server.js`) serves the isolated sandbox and evidence routes. Installed-device PWA and native mobile behavior are tracked as limitations. [Architecture](docs/ARCHITECTURE.md) · [Security](SECURITY.md) · [Vercel](docs/VERCEL_DEPLOYMENT_GUIDE.md) · [Cloud Run](docs/DEPLOYMENT.md)

| Document | Contents |
| --- | --- |
| [API and routes](API_AND_ROUTES.md) | Browser entry points and the sandbox and Firebase API surfaces |
| [Security and privacy](SECURITY_PRIVACY.md) | Consent, access control, provider boundaries and data handling |
| [Testing and QA](TESTING_AND_QA.md) | Reproduction commands, evidence scope and reports |
| [Implementation notes](implementation.md) and [delivery plan](plan.md) | Source entry points, demo steps and pending pilot work |
| [Crawler guide](ROBOT.md) | Public discovery files and site configuration |
| [Gemini integration](docs/GEMINI_INTEGRATION.md) | Image and text input, runtime schema, provider fallback |
| [AI evaluation](docs/AI_EVALUATION.md) | SafetyBench methodology, metrics and artifacts |
| [Model card](docs/MODEL_CARD.md) and [data card](docs/DATA_CARD.md) | Intended use, sample provenance and limits |
| [OpenAPI contract](docs/prototype.openapi.json) | Public sandbox API, synthetic role and response contracts |
| [Judging alignment](docs/JUDGING_ALIGNMENT.md) | Official rubric and mapped demonstration evidence |
| [Pitch and description](docs/PITCH_OUTLINE.md) | Demo sequence and draft submission description |
| [Release history](CHANGELOG.md) and [notices](THIRD_PARTY_NOTICES.md) | Changes, third-party resources and rights |

## Prior work and contributors

This implementation was requested on **1 December 2026 IST**. It extends pre-event Nirbhaya work and is recorded as prior work for the Pune Metro event. Git history records source contributions. A separately eligible build and any reuse of these files must follow organizer directions. The project manifest records the repository URL and deployment status. [Prior-work record](docs/PRIOR_WORK.md) · [License status](LICENSE) · [Project manifest](PROJECT_MANIFEST.json)

Nirbhaya project maintainers supplied the concept and existing repository. Codex implemented the evaluation prototype and accompanying checks. [Contribution guide](CONTRIBUTING.md)
