# Testing and QA

Use Node.js 24.12 or newer. Install both locked dependency sets for the full web and API checks. Firebase policy tests require Java 21 or newer.

```sh
npm ci
npm --prefix frontend/web ci
npm run build:all
npm run lint
npm run typecheck
npm run typecheck:web
npm test
npm run test:integration
npx playwright install chromium
npm run test:e2e
npm run test:accessibility
npm run test:security
npm run test:performance
npm run verify:docs
```

| Verification | Coverage |
| --- | --- |
| Jest and integration | API behavior, state transitions, provider contract and fallback |
| Playwright | Normal browser entry points, independent closure, journey consent, responsive layout, keyboard interaction and axe checks |
| Firebase policy | Actual Firestore and Storage Security Rules against emulators with synthetic identities |
| React browser | Run `npm run dev` and then `npm run test:web` in a separate terminal. Add `NIRBHAYA_TEST_GOOGLE_EMULATOR=1` to include the emulator's Google sign-in flow |
| Docs and crawler | Registry consistency, file links, OpenAPI, text routes and sitemap behavior |
| SafetyBench | Run `npm run eval:ai` with server-side Gemini configuration to measure live provider output. Mocks and live results have separate evidence |

Use [EVALUATION.json](EVALUATION.json) for recorded test results and the tested source. Check [GitHub Actions](https://github.com/Sushrut-Kale/metrodemo/actions) for a later run on the commit under review. Performance numbers are local Chromium lab measurements. [Artifacts and commands](docs/TESTING.md) · [AI evaluation methodology](docs/AI_EVALUATION.md)
