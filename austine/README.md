# Austine — source mirror and hardening work

This directory versions the three Railway Function sources for review and future migration to a repository-backed deployment.

## Services

| File | Railway service | Purpose |
|---|---|---|
| `services/research-radar.ts` | `austine-radar` | Scheduled RSS research, source scoring and idea generation |
| `services/daily-brain.ts` | `austine-daily-brain` | Editorial analysis, content planning and comment triage drafts |
| `services/media-master.ts` | `austine-media-master` | FFmpeg-based video assembly and private media output |

## Current deployment state

These files mirror the Railway staged source versions prepared on 8 December 2026. They are **not yet the connected source of the live Railway services**. Railway still stores each function inline. Do not edit only one copy: any future source change must be reviewed and synchronized deliberately.

All three Railway services are currently offline with no successful active deployment. The staged patch is not deployed.

## Required environment variables

- `AUSTINE_ADMIN_API_TOKEN` — private shared bearer token for the HTTP routes of Daily Brain and Media Master. Keep it in Railway Variables only; never commit it or expose it to browser JavaScript.
- `AUSTINE_MEDIA_ALLOWED_HOSTS` — optional comma-separated exact hostname allowlist. Defaults are `static.metricool.com`, `cdn.pixabay.com`, `pixabay.com` and `www.pixabay.com`.
- Existing `AUSTINE_S3_*` variables must remain in Railway's secret store.

## Production gates

1. Validate authentication (no token, wrong token, correct token).
2. Validate host allowlist, redirect validation, size cap and timeout behaviour.
3. Add outbound network/IP restrictions to address DNS rebinding; hostname allowlisting alone is not a complete SSRF defence.
4. Audit existing S3 objects previously written with public ACLs. Changing future writes does not retroactively make old objects private.
5. Verify a full video build, audio sync, manifest, status polling and authenticated download.
6. Deploy one service at a time and confirm a terminal Railway `SUCCESS` state before moving to the next.

See [deployment and security gates](DEPLOYMENT.md).
## Automated source checks

The repository workflow runs `node tools/check_austine_source.cjs` on commits and pull requests. It checks the presence and ordering of the HTTP authentication guards, exact media host allowlist, redirect revalidation, transfer-size/time limits, private ACL policy and Radar feed limits. It is a static contract check, not a substitute for runtime integration tests or a confirmed Railway deployment.


## API contract (source branch, not deployed)

- Daily Brain run/evolve and community reply/ingest use bounded POST JSON.
- Media Master builds use bounded POST JSON; GET is read-only for health, status, files and manifests.
- The current source mirror is not the deployed Railway function source. Keep it in review until end-to-end security tests and a separate deployment approval.
