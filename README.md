# `rivendell-forge-mf-inventory` — Inventory Microfrontend Remote

![React 19 + TS](https://img.shields.io/badge/React-19%20%2B%20TS-61DAFB?logo=react&logoColor=black) ![Coverage](https://img.shields.io/badge/coverage-100.0%25-brightgreen) ![Mutation](https://img.shields.io/badge/mutation-98.2%25-brightgreen) ![Runtime](https://img.shields.io/badge/runtime-MFE%20Remote%20%C2%B7%20SWS%20v3-6E56CF) ![License](https://img.shields.io/badge/license-MIT-blue)

Independently deployable **@module-federation/vite** remote (`mf_inventory`) serving the **Materials Vault** (and future Slice 19 **Procurement**) inside the Rivendell Forge Staff Console (`rivendell-forge-web`).

## Exposed Federated Modules

- `mf_inventory/MaterialsPage` → mounted at `/materials` by the Host App Shell

## Commands (Containerized Node 22 via Podman)

```bash
make install        # npm install inside node:22-alpine
make gen-api        # Regenerate src/api/gen/materials.d.ts from rivendell-forge-docs/openapi/
make gen-contracts  # Sync Shell SDK v1, theme CSS, CSS layers & Stryker ignorer into src/contracts/
make typecheck      # tsc --noEmit
make lint           # eslint .
make test           # vitest run (with mocked forge_shell/* SDK)
make coverage       # vitest run --coverage (HTML + LCOV)
make mutants        # StrykerJS mutation testing (Vitest runner, >= 85% gate + README badge)
make mutants-diff   # Incremental StrykerJS mutation run against changed files
make build          # Production federated ESM build (/mf/inventory/remoteEntry.js)
make dev            # Standalone dev server on :5174 proxying /v1/* -> :8080
make build-image    # Build self-contained rootless static-web-server v3 OCI image
```
