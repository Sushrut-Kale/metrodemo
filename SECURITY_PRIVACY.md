# Security and privacy

Use fictional information and permission-cleared media in a public sandbox.

## Sandbox boundary

- An opaque HttpOnly, SameSite workspace cookie scopes requests. It is Secure on HTTPS production deployments. Users can switch fictional roles inside their workspace to run the demo.
- Role policies govern report transitions and scope the officer view and commuter's private note. Users can delete reports or notes and reset the workspace. A database TTL policy is required for asynchronous Firestore cleanup.
- The sandbox records synthetic alert events. The React device handoffs open a dialer or a message draft under the user's control.
- Gemini receives bounded civic-draft input with optional re-encoded media. Journey state, private notes and contacts stay outside the draft request.

## Firebase and deployment

- Keep server credentials and provider keys out of browser bundles and repositories. Use the public Firebase client settings for the web app.
- Firebase Security Rules govern direct clients. Admin SDK operations apply application-level owner, tenant and role checks. Run the emulator policy suite for rule changes.
- Browser location requires user permission. The Aadhaar sign-up notice is approval-gated. Use the privacy and deployment docs for retention, data deletion and production review.
- `robots.txt` communicates crawler preferences. Authentication, authorization, role checks and cache policy enforce access boundaries.

[Security reporting](SECURITY.md) · [Firebase role policies](docs/FINAL_SECURITY_AND_RBAC.md) · [Privacy and retention](docs/PRIVACY_AND_DATA_RETENTION.md) · [Account deletion](docs/ACCOUNT_DELETION_RUNBOOK.md) · [Sandbox deployment](docs/DEPLOYMENT.md)
