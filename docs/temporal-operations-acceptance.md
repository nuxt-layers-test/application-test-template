# Host-owned Temporal operations candidate

Pinned to accepted Gateway master 2fd937121fa071e470002dda77a56dc69e736e39; merge only after independent Clock-qualified acceptance. The host owns the protected read-only dashboard, not the Gateway. Use the installation-specific Reader identity (not the independent test owner). No new storage or worker is provisioned by the dashboard.

Provision once in Infrastructure: `./scripts/new-desktop-temporal-consumer.ps1 -Owner application-test-template -Role Reader`. Run normal host install/typecheck/build, then `pnpm dev` on localhost. In a second terminal set `$env:APPLICATION_TEST_EXPECT_TEMPORAL = 'ready'` and run `pnpm test:temporal-http`. Sign in as admin, open Monitoring → Infrastructure · Temporal, verify Overview, Workers, Executions and schedules, Failures and reconciliation. Refresh; check keyboard focus and narrow layout. Switch to alice and confirm navigation is hidden and direct route shows access denial. Empty bounded inventory is legitimate if no work has been dispatched in this namespace; independent acceptance proves nonempty projections.

Local-only synthetic IAM; no production deployment. Scope and queue are fixed server-side, no browser-supplied namespace, raw provider IDs, payloads, credentials or mutation controls. No claim of complete inventory, worker liveness or authoritative business outcome.

All credentials and absolute RPC deadlines require the host-composed Clock with fresh infrastructure assurance. No implicit system-clock fallback. If time is not qualified the API reports degraded and observations unavailable. Existing Configuration preferences remain separate from UTC security decisions.
