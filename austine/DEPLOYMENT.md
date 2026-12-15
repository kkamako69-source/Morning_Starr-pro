# Austine — deployment and security gates

## Prepared change set

Railway project: `Austine Industry Radar`  
Environment: `production`  
Staged patch: `1e32dd04-2a4e-4941-984b-2c02ceef9145`  
Changes staged: 4 (three function sources + one shared secret variable)

The shared `AUSTINE_ADMIN_API_TOKEN` value was generated privately and stored only in Railway's staged environment variables. Its value is intentionally not documented or committed.

## Hardening in the staged source

- Daily Brain protects every HTTP endpoint except `/health` with the private bearer token. It returns 503 if the secret is not configured and 401 for an invalid token.
- Media Master applies the same authentication guard, validates URL scheme and exact hostname allowlist, revalidates redirects, applies a 20-second fetch timeout, caps individual source files at 30 MiB, limits redirects to three, and serializes builds to one concurrent job.
- Media Master removes public ACLs from new job, master and manifest writes; read endpoints remain authenticated.
- Research Radar applies a 12-second timeout and a 1 MiB limit to each RSS feed response.

## Known residual risks / work still required

- DNS rebinding is not fully eliminated by hostname allowlisting. Before public production use, add a controlled outbound proxy or egress policy that validates resolved destination IPs and prevents access to loopback, link-local and private networks at connection time.
- Existing S3 objects written by earlier versions with `public-read` ACLs are not retroactively made private. Inventory and remediate them separately before enabling the service.
- Build API inputs still need a formal request schema, user-specific authorization/roles, idempotency, rate limiting and a durable job queue before exposing the endpoint to multiple users.
- The `activeBuilds` set is a process-local concurrency guard, not a distributed lock. Keep Media Master to one replica until a database/queue-backed lock and durable job queue are implemented; scaling replicas before that can allow concurrent duplicate builds.
- No posting adapter or comment-write action is enabled. Community decisions remain suggestions; a human approval step and official platform permissions are required.
- The code snapshots are not yet connected to Railway as a GitHub source. A controlled migration to repository-backed deployments is a separate step.

## Verification before deployment

- Unit tests for missing/invalid/valid bearer tokens.
- SSRF tests for IP literals, localhost, private IP ranges, unapproved hosts and redirect-to-private-host attempts.
- Tests for oversized bodies, chunked oversized media, timeout, malformed video/audio, FFmpeg failure, duplicate job keys and concurrency.
- End-to-end test: POST/build, job status, private S3 manifest, authenticated file retrieval and checksum.
- Inspect the staged Railway diff; deploy only after the user explicitly approves.


## API contract changes prepared on 15 December 2026

- Daily Brain POST /run and POST /evolve trigger computations. The old GET invocation is rejected.
- Daily Brain POST /community/reply accepts JSON instead of placing comment text in a URL.
- Daily Brain JSON ingestion is streamed and capped: 256 KiB for community comments and 1 MiB for schedule/analytics.
- Media Master POST /build accepts at most 16 KiB JSON with 1–3 video URLs, an approved audio source, a segment length from 8–30 seconds, an allowlisted transition and an optional 24-hex job key. GET build requests are rejected.
- Read-only endpoints explicitly accept GET; unsupported methods receive 405.

These are source changes in the review branch only. They do not change Railway's live inline functions. A separate adapter update is required before deployment.

## Remaining production blockers
- Exact hostname allowlisting and redirect validation do not fully eliminate DNS rebinding. A connection-time DNS pinning or enforced outbound egress policy must be tested before enabling arbitrary media retrieval.
- The current bearer token is shared service authentication, not user-specific roles. Keep the services private and single-operator until a proper role and durable job system exists.
- The process-local build lock is not a distributed lock. Do not scale Media Master beyond one replica until the lock is moved to durable shared storage.
- Test missing / invalid / valid bearer tokens, bad methods, oversized chunked bodies, malformed JSON, invalid networks, DNS/private-IP redirects, media signatures, FFmpeg timeouts, job collision, private storage and authenticated retrieval end to end.
