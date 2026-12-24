# Application Test Template

> **In short:** a minimal Nuxt application template for independent capability acceptance and presentation testing in the Nuxt Layers ecosystem.

## Purpose

Use GitHub's **Use this template** action to create a separate test application for a capability. Each generated repository owns its capability dependencies, server-side composition, scenarios, fixtures and acceptance results. The template owns no capability-specific implementation.

## Test host startup conventions

Derived test hosts retain the Vite CSS sourcemap compatibility hook in `nuxt.config.ts` while required by the selected Nuxt/Vite baseline. `pnpm dev` initialises any required local synthetic session automatically, retains existing valid session files and discovers provisioned infrastructure consumer records through their standard protected paths. Keep actual `.env` and `.env.*` files local and Git-ignored; never commit credentials or session tokens. Explicit acceptance modes must fail closed if required infrastructure is absent; demonstration modes must not substitute for acceptance.

## Reference application toolchain

Under [ADR-0013](https://github.com/nuxt-layers/architecture/blob/master/docs/decisions/ADR-0013-development-toolchain-baseline.md), Development Tools owns the [canonical shared catalogue](https://github.com/nuxt-layers-test/development-tools/blob/master/toolchain-catalogue.json). This repository remains the reference application integration consumer. [toolchain.json](toolchain.json) records applicable selected values and the actual installation must match. It is a development configuration record, not a runtime dependency or a claim of compatibility for every artefact.

The host declares and installs Nuxt, Vue and Vue Router, and owns the Node, pnpm, TypeScript and shared test tooling. Nitro and Vite are resolved by Nuxt rather than forcibly overridden. Artefacts declare peer compatibility for shared framework packages and own their direct capability-specific libraries. Standalone libraries adopt only the applicable development tools.

When an approved catalogue advances, synchronise toolchain.json, package.json and .node-version together from Development Tools. Generate and commit the actual lockfile using the selected pnpm, then verify using a frozen install and `pnpm toolchain:verify`. The verifier checks active Node and pnpm, direct shared package declarations and installed versions, and Nitro/Vite through Nuxt's own dependency graph. Verify Corepack separately with `corepack --version`. The initial values are selected targets until the local checks pass and the generated lockfile is committed. If upstream resolution differs, investigate compatibility before changing the baseline; do not force framework overrides merely to pass verification.

Consumers synchronise applicable values from an accepted revision of this file; each retains its own lockfile and independent compatibility evidence. TypeScript 6 remains selected while the Vue type-checking stack requires it. No architecture amendment is required for routine compatible version upgrades.

## Toolchain synchronisation

[ADR-0013](https://github.com/nuxt-layers/architecture/blob/master/docs/decisions/ADR-0013-development-toolchain-baseline.md) assigns accepted Development Tools master as the version authority. The shared [Development Tools contract](https://github.com/nuxt-layers-test/development-tools/blob/master/CONTRACT.md) owns the CLI implementation.

From a consuming repository with the development dependency installed:

```powershell
pnpm toolchain:drift
pnpm toolchain:sync
pnpm install --no-frozen-lockfile
pnpm toolchain:verify
```

The application-test-template is a consumer of the shared catalogue. `toolchain:verify` checks local declarations and the installed graph against the packaged catalogue; use drift/sync to assess accepted-master freshness; to check another checkout without installing there, run `pnpm exec development-tools toolchain sync --check --root <consumer-path>` from this installed template. The legacy `scripts/sync-toolchain.mjs` path forwards to the installed CLI for existing external scripts. No duplicated verification implementation remains.

Synchronisation checks accepted master at a resolved immutable commit; explicit apply updates applicable declarations and provenance, not lockfiles, runtime engine ranges for libraries, peer compatibility or unrelated dependencies. Review the diff, regenerate the real lockfile, select Node/Corepack/pnpm and verify frozen installation and applicable checks. Offline verification checks the local snapshot and packaged catalogue, not online canonical freshness. Framework-managed resolutions are validated, not arbitrarily overridden. No auto-upgrade, commit, push or merge.

## Getting started

Install the Node.js version declared in `.node-version`, select it with `fnm use`, and install the Corepack and pnpm versions declared in `toolchain.json`. From the generated project:

```powershell
pnpm install --frozen-lockfile
pnpm toolchain:verify
pnpm dev
```

The local development server defaults to `http://localhost:3000`.

## Boundaries

- Consume a capability only through its published `CONTRACT.md` and public exports.
- Keep capability behaviour, administrative screens and server-side enforcement in their owning capability.
- Configure application navigation, fixtures and test scenarios in each derived repository.
- Consume Theme Manager's public semantic vocabulary; do not define another theme system.
- Use British English, accessible interaction and Nuxt's built-in internationalisation-friendly primitives.

## Shared test application

The template provides a themed application shell, three presentation environments (public homepage at `/`, user portal at `/portal`, administration dashboard at `/admin`), responsive collapsible administration navigation and Theme Manager in explicit local `test` mode. Derived test applications add capability-specific scenarios and navigation; they do not need to implement their own application shell.

Open `http://localhost:3000/` for the public homepage, `/portal` for the future signed-in user workspace, `/admin` for the test dashboard or `/theme-manager` to exercise Theme Manager. Each environment has navigation to all three. Public and portal pages use their own Nuxt layouts without the administration sidebar; existing capability routes retain the default administration layout. Sidebar sections can be expanded and collapsed, and mobile navigation is overlaid.

These are presentation environments, not enforced security domains. Navigation is deliberately available without sign-in for local testing. The portal contains no private data or real privileges. The local synthetic session is only a test adapter. Future Authentication, Authorisation and IAM Integration must enforce access and administrative context on the server before protected content is introduced.

This is a **local-only development and test template**. Theme Manager test mode provides unauthenticated management endpoints, so do not publish the template as a public server.

The Theme Manager dependency tracks accepted development `master`; after its revision changes, refresh and commit the dependency lockfile to capture the exact tested commit. Before release adoption, replace the moving Git reference with an immutable release reference.

## Top application bar

The shared shell includes a logo/identity link, a Theme Manager-backed Appearance menu (theme picker and system/light/dark preference), and a reserved authentication-status area.

The authentication area shows the current synthetic identity or **Not signed in**, with local sign-in and sign-out controls. Real IAM is not supplied; derived applications must replace this host-only adapter before deployment. The colour-mode preference is stored in the test application's `test-colour-mode` cookie; it is separate from Theme Manager's selected-theme cookie. As in the reference site, the host controls the `html.dark` class.

The header is part of the shared test application and does not add UI dependencies to Theme Manager.

## Configurable branding

The homepage, top bar and sidebar share `TestBrand`, which reads `testBrand` from the host application's `app/app.config.ts`. The initial logo is expected at `public/nuxt-layers-logo.png`; until that image is added, a simple fallback mark is shown.

Derived test applications can override `testBrand.name`, `testBrand.logoSrc` and `testBrand.logoAlt` in their own application config without editing shared shell components. The name defaults to **Nuxt Layers Test** if omitted or blank, is rendered as ordinary Vue text (not HTML), and is truncated when space is limited. The logo path must be a local absolute path (for example `/my-brand.png`); invalid paths fall back to the placeholder mark. Text is shown beside the logo on the homepage and expanded sidebar, and on wider toolbar layouts. Keep brand selection host-owned; a future Configuration capability can supply these settings through the host without introducing a Theme Manager dependency.

## Capability navigation identity

The Theme Manager sidebar link uses the `/theme-manager-logo.png` public asset owned by the composed Theme Manager layer. Its text label remains accessible. The image is optional and hidden on load failure. This link requires Theme Manager PR #18 to be merged and the consumer lockfile refreshed to its accepted revision; verify the asset responds at `/theme-manager-logo.png` before merging this integration PR.

## Workspace navigation

Dashboard and planned business areas occupy the primary sidebar. The account popover has five functional disclosures: Personal, Appearance, Monitoring, Settings, and Test and Development. Only one disclosure is expanded at a time. Personal contains planned Profile, Identity and Security (credentials, MFA and recovery), and Accounts (personal financial settings), alongside sign-in/out. Appearance contains theme selection, Theme Manager, and planned UI Components and Page Builder. Monitoring contains Clock, Logging and Audit, with Observability planned; authorised Configuration management remains under Settings. The deliberate Configuration denial path, environment switching and synthetic actor switching remain under Test and Development. Planned entries are disabled and introduce no simulated IAM, payment or other capability behaviour. The former capability directory and dashboard directory card are removed. Navigation uses consistent lightweight 20px current-colour SVG icons, while existing artefact branding remains intact. This is a local presentation change, not a new IAM contract.

## Configuration and Clock integration

Configuration PR #19 has been accepted and squash merged at `cde435c69f85a1722eb9a1761b04aeb185533306`. The template tracks accepted Configuration master; regenerate and commit the consumer lockfile, verify the resolved revision, and run the affected integration checks whenever the dependency advances.

From Infrastructure, verify the consumer contract and provision a dedicated owner once (never reuse the independent acceptance owner):

```powershell
.\scripts\verify-desktop-consumer-contract.ps1
.\scripts\new-desktop-database-owner.ps1 -Owner application_test
.\scripts\get-desktop-utc-status.ps1
````

From this repository, refresh the lockfile locally, typecheck, migrate with the scoped migration role, then start the host:

```powershell
pnpm install --no-frozen-lockfile
pnpm typecheck
pnpm db:migrate
Remove-Item Env:APPLICATION_TEST_TOKEN -ErrorAction SilentlyContinue
pnpm dev
```

Open http://localhost:3000 in your normal browser, select **Sign in**, and choose admin, alice, bob, reader or outsider. The default `admin` is the synthetic Domain 2 Installation Owner and Administrator, with a separate platform-governance group and platform Configuration permission only. Alice and bob manage group A; reader and outsider exercise denial paths. Admin's Clock resolves platform preferences; alice, bob and reader resolve group A, and outsider resolves group B. Anonymous visitors resolve only public platform preferences, using explicitly labelled Clock defaults when none are visible. Ordinary time remains available without IAM or protected preferences; the local diagnostic sample uses Clock defaults if Configuration resolution fails. Both infrastructure evidence and required-UTC diagnostic endpoints require the synthetic installation administrator. Internal required-provider use is not subject to these diagnostic route permissions. Admin has no implicit tenant business-data access and cannot bypass Configuration's approval or risk requirements. The host-only `requireLocalInstallationAdministrator` guard is available for later operational endpoints. A development-only, same-origin POST creates an opaque, HttpOnly, SameSite=Strict session cookie with an eight-hour lifetime. Sessions are held in server memory and revoked on sign-out, actor switch, expiry or server restart. The loopback HTTP listener is the trust boundary: any local user with access to the host can select a synthetic identity. Do not expose, proxy or deploy this host. The Git-ignored .env.application-test remains the secret source for the independent header-based acceptance harness; `pnpm dev:browser alice` is optional. No real IAM assurance is asserted. The public, portal and administration domains remain separate presentation domains, not yet authenticated route boundaries.

From Account and settings → Settings open Configuration, search for `clock.time-zone`, set `Europe/London`, save, and verify the applied history and Clock page after refresh and host/backend restart. Test all six preference keys, invalid patterns/zones, group denial and the signed-out case. Only group/tenant/platform defaults are declared; personal preferences remain Profile-owned. UTC evidence uses the protected ProgramData publisher file; missing, stale or degraded evidence is not trusted. Clock samples remain labelled unverified: publisher evidence does not itself grant authority to a protected domain operation. Check UTC-01 and APP-03 with the Infrastructure verifiers, and DB-01 with the actual owner, including recovery. Run `pnpm build` and check light/dark and keyboard presentation locally. Commit the generated lockfile before approval.

### Required UTC reading acceptance

Clock diagnostics presents the ordinary unverified sample separately from the host-owned infrastructure assurance panel, embedded via Clock's optional presentation slot. The panel fetches evidence and the qualified reading in one response every five seconds, with a manual refresh and explicit expiry; browser time may suppress stale display but never qualifies a reading. The required UTC endpoint remains available independently. The latter consumes the protected read-only Infrastructure file and the reviewed desktop UTC v2 policy snapshot (Infrastructure a9880ab); it validates the local machine, policy revision, configured peers, authentication, freshness and published quality bounds. The snapshot is a consumer compatibility boundary: reconcile with Infrastructure before adopting a newer policy revision. A required reading uses Clock's explicit required provider, and returns HTTP 503 without a timestamp when evidence is missing, stale or fails any check. Its qualification is local desktop-policy assurance, not a business-domain authorisation or proof of production time accuracy.

After persisting Europe/London in the fixture group via Configuration's Settings GUI, use a second terminal with the same local session file (clear any old environment override first):

```powershell
pnpm test:utc
$env:APPLICATION_TEST_EXPECT_UTC = 'qualified'
pnpm test:clock-integration
````

For failure acceptance, have the Infrastructure operator stop the publisher using the supported procedure and allow its record to expire; do not modify or replace the protected file. Set APPLICATION_TEST_EXPECT_UTC to unavailable and repeat the integration test. Resume the publisher using the operator procedure, confirm fresh evidence and repeat with qualified. Check the Clock page's required reading changes accordingly; ordinary diagnostic readings remain explicitly unverified. These tests do not waive UTC-01, APP-03 or any other owner acceptance gate. Do not use this local application in production.

## Architecture conformance

This repository consumes the shared development-only package `@nuxt-layers-test/development-tools`. The package owns verifier algorithms and regression tests. This repository retains its own reviewed composition manifest, contract checks and functional acceptance. Do not copy the common implementation or substitute generic verifier tests for actual consumer checks.

```powershell
pnpm check:architecture
pnpm report:architecture
```

Strict verification is expected to fail while the host has incomplete attribution or excessive composition. Quality runs local toolchain verification, existing functional checks and the explicitly labelled composition report, not a passing conformance gate.

Both commands show the score/target table and counts. For detailed per-file JSON and additional checks:

```powershell
pnpm exec development-tools architecture composition scripts/architecture-composition.json --report
pnpm exec development-tools architecture inventory <literal-marker>
pnpm exec development-tools architecture upgrade <baseline-commit> <candidate-commit>
```

A composition selection is complete only after actual attribution review. Upgrade comparison checks committed consumer source independence, not actual dependency compatibility, migration, runtime acceptance or operational completeness. Keep the applicable real-provider, headless, browser and security tests in their owning repositories. Existing artefacts do not acquire the dependency automatically; adopt it during their corrective work. Standalone libraries without a composition operation can use the layout command without an artificial manifest.

## Shared acceptance helpers

The host browser tests reuse the Development Tools responsive layout, keyboard and colour-mode checks; Temporal Gateway acceptance uses the common axe runner with the existing explicit approved-script requirement. Error Normalisation uses the shared no-store and disclosure checks. The existing scenario-specific assertions, credentials, permissions, provider lifecycle and manual presentation approval remain host-owned. Browser and HTTP acceptance still require the authorised local development environment. A full dependency graph requires reviewed runtime and extension edges; do not treat the shared graph algorithm as a completed ecosystem assessment.

### Logging reconstruction

Reintroduced from the Logging-free, frozen-install/typecheck/build verified baseline 2cf57132d97dc026843bac4554385f24c8ffd215. The host calls the public `composeLogging` once, supplies its existing scoped PostgreSQL, caller and Clock ports, and explicitly registers its own diagnostic catalogue and source authority. Logging owns rule construction, the bound producer registry, schema, API, client and GUI. Source observations remain host-owned; unavailable diagnostics do not change source outcomes. The server-to-server producer API remains disabled. The source publication is limited to genuine host-owned observations, not the private operational diagnostics of other artefacts. Synthetic local identity and scope policy is not production IAM. Existing diagnostic data was not removed. Full composition attribution and current-revision operational acceptance remain required.

The host diagnostic output is a separate source-owned public port, independently tested with a recording consumer and with no Logging dependency. Only the composition root connects Logging's registered producer to it. All operational source call sites and common provider lines are still conservatively attributed until complete ownership/accounting verification; no line-count exception is claimed.
