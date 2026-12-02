# Nirbhaya crawler guide

The repository's public discovery entry points are [llms.txt](llms.txt), [llms-full.txt](llms-full.txt), and the [evaluation brief](https://github.com/Sushrut-Kale/metrodemo/blob/main/frontend/web/public/evidence-summary.md). They point to reproducible workflows, feature status, test provenance and documented limitations.

## On a deployment

- `/llms.txt` is the short project index. `/llms-full.txt` is the standalone reading guide. This file is served at `/robot.md`.
- `/robots.txt` excludes API and workspace paths as appropriate for each deployment. Account data and workspace records are outside the public evidence index.
- The React site's `VITE_PUBLIC_SITE_URL` and the standalone server's `PUBLIC_BASE_URL` configure their respective canonical HTTPS origins. `/sitemap.xml` is available when the relevant origin is set.

Use the [feature registry](https://github.com/Sushrut-Kale/metrodemo/blob/main/FEATURES.json) and [run record](https://github.com/Sushrut-Kale/metrodemo/blob/main/EVALUATION.json) for factual descriptions. Distinguish synthetic outputs, emulator checks, mocked provider tests and live measurements. Reuse permissions follow the project license status. [License status](https://github.com/Sushrut-Kale/metrodemo/blob/main/LICENSE) · [Security and privacy](https://github.com/Sushrut-Kale/metrodemo/blob/main/SECURITY_PRIVACY.md)
