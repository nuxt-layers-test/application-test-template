# Host-owned Temporal operations candidate

Pinned to accepted Gateway master 2fd937121fa071e470002dda77a56dc69e736e39; merge only after independent Clock-qualified acceptance. The host owns the protected read-only dashboard, not the Gateway. Use the installation-specific Reader identity (not the independent test owner). No new storage or worker is provisioned by the dashboard.

Provision once in Infrastructure: `./scripts/new-desktop-temporal-consumer.ps1 -Owner application-test-template -Role Reader`. Run normal host install/typecheck/build, then `pnpm dev` on localhost. In a second terminal set `$env:APPLICATION_TEST_EXPECT_TEMPORAL = 'ready'` and run `pnpm test:temporal-http`. Sign in as admin, open Monitoring → Infrastructure · Temporal, verify Overview, Workers, Executions and schedules, Failures and reconciliation. Refresh; check keyboard focus and narrow layout. Switch to alice and confirm navigation is hidden and direct route shows access denial. Empty bounded inventory is legitimate if no work has been dispatched in this namespace; independent acceptance proves nonempty projections.

Local-only synthetic IAM; no production deployment. Scope and queue are fixed server-side, no browser-supplied namespace, raw provider IDs, payloads, credentials or mutation controls. No claim of complete inventory, worker liveness or authoritative business outcome.

All credentials and absolute RPC deadlines require the host-composed Clock with fresh infrastructure assurance. No implicit system-clock fallback. If time is not qualified the API reports degraded and observations unavailable. Existing Configuration preferences remain separate from UTC security decisions.

## Presentation alignment (6 December 2026)

The presenting owner is this host under ADR-0015. Gateway, independent provider acceptance, UI and Theme Manager packages are unchanged. The existing host pin and lockfile remain authoritative; there are no dependency changes. Architecture baseline: 7946e3655f251c1aeca7b82e291fa0a46dd48d6d. Logging reference: 7fbfcaf4d61323228e3304d291b9bea7a58f3173; UI: 026bf19005e86bcf1496d7839c16570713aee17c.

- UX-01–09: shared UiSurface, UiNavigation, UiWorkspace, UiButton, UiInput, UiBadge, UiTable, UiAlert and UiEmptyState; responsive first-page record filtering and selected-section links; no extra provider calls for section selection or search.
- UX-10–12: real secured Reader browser journey, both effective colour modes, six representative viewport sizes, narrowed workspace, keyboard activation, 44px targets, single main, authorisation denial and explicit provider-only wording. Separate intercepted-response fixtures exercise nonempty, filtered, confirmed empty, unavailable, pending and failed rendering without asserting provider behaviour. HTTP tests cover admin scope, redaction, no-store, framing and referrer policy.
- Infrastructure gates WF-01, WF-02, SEC-01, UTC-01 and APP-03 remain with the existing infrastructure/independent acceptance and qualified host integration. The presentation does not change the provider contract or acceptance authority.
- Manual visual/usability review and assistive-technology/contrast checks remain owner acceptance gates. Automated geometry and keyboard tests do not prove WCAG conformance. No additional axe dependency has been introduced.

Run the existing secured independent acceptance only if its current dependency graph has not already been accepted; this is a host-only presentation change. Run host temporal HTTP and browser tests against the real local development stack with APPLICATION_TEST_EXPECT_TEMPORAL=ready. Also verify existing Configuration, Clock, Logging and Message Queue integration after composition, using the already-provisioned fixtures. Record manual approval before merging.
