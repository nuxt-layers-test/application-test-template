# Audit candidate acceptance

Temporary dependency pin 181b12d0bdb1e71ba3fd5545507f56d727df8a58; never merge this branch with a candidate pin. Resolve and commit the genuine pnpm lockfile before frozen install. Audit must first be independently accepted and squash-merged. Then replace the candidate pin with its accepted master SHA, regenerate lockfile and rerun affected checks.

Docker Desktop: provision owner audit with Infrastructure new-desktop-database-owner.ps1; use separate migration/runtime connections, run db:migrate:audit. Qualified UTC publisher required for application fixture intake. No real IAM, external custody, legal policy or witness is configured. Synthetic local host controls permit scoped read, review, hold, checkpoint, export and attestation; release/disposal/governance/external operations remain denied until an approved real policy is supplied. The test-only fixture endpoint requires the explicit local test token and derives actor/tenant/source server-side. It is not a production producer or outbox.

Run test:audit-postgres (independent headless public contract, restart connection and RLS), test:audit-http, test:audit-browser with the local dev host running for HTTP/browser. Manual approval: compare Audit against Logging, light/dark, 320–1920 and narrow container, keyboard, focus, status, commands and empty states. DB-01 scoped isolation/recovery, UTC-01 and installation APP-02/03/04 remain applicable. No acceptance result claimed. Browser test does not establish full WCAG; axe and manual review pending.

Independent Nuxt, PostgreSQL, HTTP and browser/axe acceptance is owned by [audit-test PR #1](https://github.com/nuxt-layers-test/audit-test/pull/1). This repository verifies application integration, not an embedded provider host.
