# Nirbhaya repository guide

Nirbhaya follows synthetic civic observations from report to verified closure. Preserve the split between the public sandbox and the prior-work application.

- `src/prototype/` owns the sandbox route handler, deterministic state, Gemini adapter, storage and standalone server.
- `frontend/dashboard/` owns the dashboard modules. `npm run build:dashboard` bundles them into the browser entry point. `public/prototype/` contains the HTML, stylesheet and evaluation page assets. Use native accessible controls and text insertion for user content.
- `src/app.ts`, `src/modules/` and `src/services/` own the legacy Firebase/Express API. Its route and role contracts differ from the sandbox.
- `tests/` contains Jest API/unit tests plus Firebase Emulator policy tests. `browser-tests/` contains Playwright scenarios.
- `FEATURES.json` and `EVALUATION.json` provide canonical implementation and run evidence. Regenerate the OpenAPI contract with `npm run generate:api` after schema changes.

Use Node 24.12+ and npm for development and emulator tests. Install with `npm ci`. Run `npm run build`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:integration`, `npm run test:e2e` and `npm run verify:docs`. Run `npm run test:security` with Java 21+ and emulators. See [Testing](docs/TESTING.md) for report output and actual command scope.

Keep provider credentials server-side. Use relative TypeScript imports within a feature area and reuse existing validators. Maintain document compatibility, use transactions for Firestore writes and run actual emulator policy tests before deployment. Firebase Security Rules apply to direct clients. Admin SDK callers enforce owner and tenant rules explicitly. Never disable access controls to fix a database issue or expose service-account credentials in browser assets.

The Gemini adapter accepts bounded civic text and optional re-encoded media and validates all returned fields. It supplies drafts only. Emergency paths are deterministic and require explicit consent. Tests and sandbox deployments must never send real alerts. Label police, identity, voice or carrier simulations accurately. Keep existing tests, and mark implemented features verified only when evidence exists.

Definition of done includes a working normal entry point, scoped regression tests, matching API/docs and evidence derived from execution. See [Architecture](docs/ARCHITECTURE.md) and [Limitations](docs/LIMITATIONS.md).

The root [API guide](API_AND_ROUTES.md), [features matrix](FEATURES_MATRIX.md) and [QA guide](TESTING_AND_QA.md) summarize the detailed docs and registries. The root [project index](llms.txt), [full text guide](llms-full.txt) and [crawler guide](ROBOT.md) are the source files for the public discovery endpoints.

## Git and Version Control Policy

- Never automatically create Git commits or push changes.
- Developers create commits manually using their own configured Git name and verified GitHub email. Never commit under an automated agent account.
- Leave changes in the working tree for human review. Summarize the changed files and suggest a commit message so the developer can review, stage, and commit manually.
- Preserve accurate author and co-author attribution and disclose AI assistance accurately.
- Obtain explicit repository-owner approval before rewriting shared Git history or force-pushing.
