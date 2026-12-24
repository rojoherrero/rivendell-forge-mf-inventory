# Engineering Guidelines — `rivendell-forge-mf-inventory`

Inventory Microfrontend Remote (`mf_inventory`) for **The Forge of Rivendell**, routed at `/mf/inventory/*` behind the `:8080` gateway per [ADR 0013](../rivendell-forge-docs/docs/adr/0013-microfrontends-architecture.md) and [Spec 007](../rivendell-forge-docs/specs/007-microfrontends.md).

## Architectural Rules

1. **Contract-Driven OpenAPI & Shell SDK:**
   - Generate `src/api/gen/materials.d.ts` via `make gen-api` from `../rivendell-forge-docs/openapi/materials-v1.yaml` — never hand-edit generated DTOs.
   - Sync `src/contracts/{forge-shell-v1.d.ts,twilight-forge-theme.css}` via `make gen-contracts` from `../rivendell-forge-docs/contracts/mfe/` so `Containerfile` builds remain 100% self-contained.
2. **Zero Auth/Token Duplication:**
   - Never read `sessionStorage` or implement refresh loops inside this remote. Always use `createAuthenticatedClient` from `forge_shell/api` and `useAuth` from `forge_shell/auth`.
3. **CSS Isolation (Tailwind v4):**
   - Federated modules import `src/styles/remote.css` (`@import "tailwindcss/theme" reference;` + synced `twilight-forge-theme.css` + `@import "tailwindcss/utilities";`) — never import `@import "tailwindcss/preflight";` in federated entrypoints.
4. **SOLID & Coverage Gates:**
   - Keep all non-test source files cohesive and ≤ 350 LOC.
   - Run `make typecheck`, `make lint`, `make coverage` (≥ 80% line coverage), `make build`, and `make build-image` before finishing changes.
