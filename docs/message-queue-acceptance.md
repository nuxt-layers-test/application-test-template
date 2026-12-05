# Message Queue application composition

Local Docker Desktop development only. Message Queue presentation composes the same pinned first-party UI layer as Logging; native expanded tables and labelled form controls remain artefact-owned. Candidate pin requires local acceptance and replacement with the canonical merged Message Queue revision before this PR merges. The pinned Message Queue revision uses migration 006. Apply MQ's owner-scoped migrations and finish independent acceptance before declaring this integration accepted. The Configuration schema remains owned by the application's existing scoped Configuration owner. MQ API access uses the distinct MQ runtime role, never a migration/bootstrap credential.

## Local authority and settings

- Installation administrator (`admin`) reads and controls the installation fixture scope only. Alice and Bob operate the separate tenant A scope. Reader reads tenant A only; outsider and anonymous users are denied. No actor or tenant is accepted from browser input. These are synthetic permissions, not IAM integration.
- Protected mutations require loopback same-origin requests, a current synthetic operator session with 15-minute recency and allowlisted JSON. Configuration application accepts confirmation only; the server resolves effective Configuration values, definition versions and provenance. All nine bounded settings are registered alongside Clock declarations. The exact effective snapshot is fingerprinted, checked again before commit and applied by revision-checked MQ control. A changed setting is not automatically applied; use the explicit apply command. Missing or incompatible settings are not substituted.
- Real infrastructure-qualified Clock readings carry a SHA-256 reference to the exact publisher evidence; no fallback. Provider observation is scoped pointer consistency only. Audit pending means source-owned recoverable control evidence, not independent Audit receipt. Real lifecycle authority is absent; retirement and preservation controls remain denied in the host.
- Native exports use the artefact's server contract and GUI. The host does not expose worker credentials, dispatch, arbitrary payloads or raw SQL via HTTP.

## Local acceptance

Stop the independent fixture server and any other queue workers. Apply Message Queue migrations through 006 via its existing `scripts/invoke-local-acceptance.ps1` and complete the independent acceptance. The application uses already provisioned `message_queue`, `mq_test_producer`, `mq_test_consumer_a`, `mq_test_consumer_b` and `application_test` owners. The three fixture producer/consumer tables must already exist (independent `pnpm db:migrate`). No reprovisioning is required.

Run `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm db:migrate`, `pnpm build`, `pnpm dev`. With the host running on localhost:3000, use a second terminal:

```powershell
pnpm mq:fixture tenant
pnpm mq:fixture installation
pnpm test:mq-http
pnpm test:mq-browser
```

Each explicit workload applies the real effective Configuration and registers two fixed demo subscriptions if absent; commits a synthetic producer business record and source-owned outbox; hands off via the public contract; durably checkpoints the source and invokes independent consumer intake transactions. The worker is not exposed over HTTP. The initial provider leases globally, so run these workloads serially on the dedicated local development backend, not alongside other active queue workers. If interrupted, resume the printed event UUID with `pnpm mq:fixture tenant <event-uuid>` (or `installation`); do not invent a replacement identity for unresolved custody. The script is not a production worker deployment or general-purpose broker controller.

Open Monitoring → Message Queue after signing in as Alice, reader or admin. The application and independent fixture use different scopes, so the latter's test records are not visible. Remaining production obligations: real IAM/Privacy/Legal/Audit composition, automatic policy refresh under approved authority, worker scheduling/liveness, full metadata erasure, verified backup/restore, fairness and provider migration/performance qualification.
