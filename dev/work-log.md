# Work Log — `rivendell-forge-mf-inventory`

Chronological record of completed slices, refactors, verification results, and metrics for the Inventory Microfrontend Remote (React 19 + TypeScript + Vite Module Federation).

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
