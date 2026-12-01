# Gemini context for Nirbhaya

Read [AGENTS.md](AGENTS.md) for setup, structure and privacy rules. The standalone TypeScript/Express sandbox serves an HTML/CSS/JS interface for civic reporting and uses Firestore only when an isolated project is configured.

The Gemini adapter in `src/prototype/gemini.ts` sends a selected locale, civic description and optional normalized image to the Developer API. It requests JSON and validates category, summary, observed condition and unknowns. The configured model is selected with `PROTOTYPE_GEMINI_MODEL`. There is no function calling in the prototype. Human review and deterministic client/server roles control publishing, moderation, resolution and simulated emergency events.

Run `npm test` for mocked adapter regressions and `npm run eval:ai` for the live SafetyBench when credentials are available. Use synthetic inputs and preserve uncertainty. See [Integration](docs/GEMINI_INTEGRATION.md), [Evaluation](docs/AI_EVALUATION.md) and [Security](SECURITY.md).
