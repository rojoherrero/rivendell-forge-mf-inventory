# Changelog — `rivendell-forge-mf-inventory`

Chronological record of completed slices, refactors, verification results, and metrics for the Inventory Microfrontend Remote (React 19 + TypeScript + Vite Module Federation).

---

## 2026-12-27 — Slice 11 Wave 3: StrykerJS Mutation Testing Gate (`mf_inventory`)

### Summary of Changes
- Added `@stryker-mutator/core@10.2.0` and `@stryker-mutator/vitest-runner@10.2.0`, wired `mutants` and `mutants:diff` npm scripts and `Makefile` targets (`MUTATION_MIN_SCORE ?= 85`, automated README mutation badge via `update-mutation-badge.sh`), and synced `src/contracts/stryker-jsx-ignorer.mjs` in `make gen-contracts`.
- Created `stryker.config.mjs` targeting `MaterialsPage.tsx`, `CreateMaterialModal.tsx`, `StockAdjustmentPanel.tsx`, and `MaterialDetailModal.tsx` with Vitest `perTest` coverage analysis, `jsx-ui-attributes` ignorer, bounded worker concurrency (`concurrency: 4`), and `thresholds: { high: 90, low: 85, break: 85 }`.
- Excluded `reports/` and `.stryker-tmp/` from ESLint, `.gitignore`, and `.containerignore` (plus `stryker.config.mjs` in `.containerignore`), added the `![Mutation]` badge and commands to `README.md`, and exposed `data-tone` on `MockToastProvider` for toast assertions.
- Split and expanded Vitest suites into focused SRP test files (`CreateMaterialModal.test.tsx`, `StockAdjustmentPanel.test.tsx`, `MaterialDetailModal.test.tsx`, `MaterialsPage.test.tsx`, and trimmed `materials.test.tsx`), killing baseline surviving/uncovered mutants across form payloads, trimming, pending/retry states, fallback errors, cache invalidation, RBAC tab/fetch gating, search, and modal lifecycle.

### Metrics & Verification
- **Mutation Score (`make mutants`):** Improved from **51.82%** baseline (`142` killed, `0` timeout, `124` survived, `8` noCoverage) to **98.18%** (`269` killed, `0` timeout, `5` survived, `0` noCoverage, `24` ignored); README badge updated to `98.2%` (`brightgreen`).
- **Tests & Coverage (`make coverage`):** **14/14** unit tests passing across 5 test files; **100.0%** line/statement/function coverage (`98.57%` branches); max modified/created file **242 LOC** (`src/pages/MaterialsPage.test.tsx`).
- **Checks:** `make gen-contracts`, `make typecheck`, `make lint`, `make test`, `make coverage`, `make mutants`, `make mutants-diff`, `make build`, and `make build-image` (`localhost/rivendell-forge-mf-inventory:local`) all passed.

---

## 2026-12-26 — Slice 10 Wave 3: Centered `MaterialDetailModal`, Eyebrow Copy & Standalone BFF/CSRF Parity

### Summary of Changes
- Synced Shell SDK v1 contracts (`make gen-contracts`) picking up `--color-mithril-400`, upgraded `ModalShellProps` (`size`, `titleAdornment`, `variant`), and removed `DrawerShell`.
- Replaced `MaterialDetailDrawer` with centered two-column `MaterialDetailModal` (`ModalShell` `size="detail"` + `titleAdornment`, `lg:grid-cols-[1.35fr_1fr]`): left column shows 3-card stock strip, notes, and staff `Stock Movement Ledger`; right column renders extracted `StockAdjustmentPanel` (SRP) for managers or a balanced read-only `Vault Summary` panel for patrons/smiths.
- Updated `MaterialsPage` to mount `MaterialDetailModal` and trimmed the page eyebrow copy from `"Raw Stock Ledger · Swift + gRPC"` to `"Raw Stock Ledger"`.
- Removed `DrawerShell` from `src/dev/shellStubs.tsx` and `src/test/shellMocks.tsx`, upgraded both `ModalShell` implementations (`size`, `titleAdornment`, `variant`, Escape-key and backdrop dismissal), and mirrored Host BFF/CSRF middleware (`credentials: "same-origin"` + `X-Forge-CSRF: 1` on mutating HTTP methods).

### Metrics & Verification
- **Checks:** `make typecheck`, `make lint`, `make coverage`, and `make build` all passed; zero `DrawerShell` references remain in `src/`.
- **Tests & Coverage:** **6/6** unit tests passing; **97.74%** line/statement coverage (93.49% branches); max non-test file **262 LOC** (`src/pages/MaterialsPage.tsx`; `MaterialDetailModal.tsx` 217 LOC, `StockAdjustmentPanel.tsx` 120 LOC).

---

## 2026-12-24 — Slice 7.2: Pilot Inventory Microfrontend Remote (`mf_inventory`)

### Summary of Changes
- Bootstrapped SHA-256 polyrepo `rivendell-forge-mf-inventory` with containerized Node 22 `Makefile` (`gen-api`, `gen-contracts`, `typecheck`, `lint`, `test`, `coverage`, `build`, `dev`, `build-image`) and `@module-federation/vite` (`base: "/mf/inventory/"`, exposes `./MaterialsPage`, consumes `forge_shell/{auth,toast,api,ui}`).
- Migrated Materials Vault (`MaterialsPage`, `CreateMaterialModal`, `MaterialCard`, `MaterialDetailDrawer`, `MaterialFilters`, `ReservationsTable`, `constants`) consuming `createAuthenticatedClient` from `forge_shell/api` and Preflight-free Tailwind v4 utilities (`src/styles/remote.css`, tree-shaking `standalone.css` out of production builds).
- Added lean standalone dev harness (`src/dev/`, `:5174` proxying `/v1/*` → `:8080`) and Vitest Shell SDK mocks (`src/test/`).
- Packaged in a rootless Rust `joseluisq/static-web-server:3.0.0-beta.6` scratch container (`sws.toml`, `:8080`, `USER 65532:65532`, `no-cache` on `remoteEntry.js`/`entry.js`, `immutable` on `/assets/**` & `*.wasm`, real `404` on missing chunks).

### Metrics & Verification
- **Tests & Coverage (`make coverage`):** **5/5** unit tests passing; **97.57%** line/statement coverage (93.27% branches); max source file **262 LOC** (`src/pages/MaterialsPage.tsx`).
- **OCI Image & Runtime:** **9.84 MB** OCI image (~9.9 MB RAM); verified `no-cache` on `/mf/inventory/remoteEntry.js`, `immutable` on hashed JS/CSS, `404` on missing chunks, `/readyz` OK, and graceful stop/restart failure isolation with zero Host rebuild.

### Post-E2E Browser Regression Fix
- Updated `src/styles/remote.css` to `@import "tailwindcss/utilities" layer(utilities);` and wired `src/contracts/mfe-css-layers.ts` (`mfeCssLayersPlugin`) in `vite.config.ts` and `Makefile` `gen-contracts` so remote Tailwind v4 utilities never override Host or sibling MFE responsive `@media` rules (`97.7%` coverage, verified live in headless Chrome).
