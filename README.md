# `rivendell-forge-mf-inventory` — Inventory Microfrontend Remote

Independently deployable **@module-federation/vite** remote (`mf_inventory`) serving the **Materials Vault** (and future Slice 13 **Procurement**) inside the Rivendell Forge Staff Console (`rivendell-forge-web`).

## Exposed Federated Modules

- `mf_inventory/MaterialsPage` → mounted at `/materials` by the Host App Shell

## Commands (Containerized Node 22 via Podman)

```bash
make install        # npm install inside node:22-alpine
make gen-api        # Regenerate src/api/gen/materials.d.ts from rivendell-forge-docs/openapi/
make gen-contracts  # Sync forge-shell-v1.d.ts & twilight-forge-theme.css into src/contracts/
make typecheck      # tsc --noEmit
make lint           # eslint .
make test           # vitest run (with mocked forge_shell/* SDK)
make coverage       # vitest run --coverage (HTML + LCOV)
make build          # Production federated ESM build (/mf/inventory/remoteEntry.js)
make dev            # Standalone dev server on :5174 proxying /v1/* -> :8080
make build-image    # Build self-contained static Caddy OCI image
```
