# Audit integration acceptance

Accepted Audit master pin: 97334f8946d96a15a15b29e2c8cbc353c209a68a (squash-merged PR #1). Its tree is identical to the independently accepted candidate. Verify the regenerated lockfile and rerun affected application integration checks before final acceptance.

Docker Desktop: provision owner audit with Infrastructure new-desktop-database-owner.ps1; use separate migration/runtime connections, run db:migrate:audit. Qualified UTC publisher required for application fixture intake. No real IAM, external custody, legal policy or witness is configured. Synthetic local host controls permit scoped read, review, hold, checkpoint, export and attestation; release/disposal/governance/external operations remain denied until an approved real policy is supplied. The test-only fixture endpoint requires the explicit local test token and derives actor/tenant/source server-side. It is not a production producer or outbox.

Run test:audit-postgres (independent headless public contract, restart connection and RLS), test:audit-http, test:audit-browser with the local dev host running for HTTP/browser. Manual approval: compare Audit against Logging, light/dark, 320–1920 and narrow container, keyboard, focus, status, commands and empty states. DB-01 scoped isolation/recovery, UTC-01 and installation APP-02/03/04 remain applicable. No acceptance result claimed. Browser test does not establish full WCAG; axe and manual review pending.

Independent Nuxt, PostgreSQL, HTTP and browser/axe acceptance is owned by [audit-test PR #1](https://github.com/nuxt-layers-test/audit-test/pull/1). This repository verifies application integration, not an embedded provider host.
