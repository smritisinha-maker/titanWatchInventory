# Titan Watch Inventory — Command Center

A full-stack inventory management system for the Titan Watch Store chain. Manage products, stores, inventory levels, stock transfers, and personnel across multiple locations.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET` — JWT signing secret

## Stack

- pnpm workspaces, Node.js, TypeScript 5.9
- API: Express 5 (port 8080, path `/api`)
- Frontend: React + Vite (port dynamic, path `/`)
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Auth: JWT with Bearer tokens, stored in localStorage as `titan_token`
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/api-server/src/routes/` — all route handlers (auth, users, stores, products, inventory, dashboard)
- `artifacts/api-server/src/lib/auth.ts` — JWT helpers (signToken, verifyToken, requireAuth middleware)
- `artifacts/inventory-app/src/pages/` — all page components (dashboard, products, stores, inventory, users, login, signup)
- `artifacts/inventory-app/src/contexts/AuthContext.tsx` — JWT auth context
- `artifacts/inventory-app/src/components/layout/AppLayout.tsx` — sidebar layout
- `lib/db/src/schema/` — Drizzle schema files (users, stores, products, inventory, inventoryHistory)
- `lib/api-zod/src/generated/api.ts` — auto-generated Zod schemas from OpenAPI
- `lib/api-client-react/src/generated/api.ts` — auto-generated React Query hooks
- `lib/api-spec/openapi.yaml` — source of truth for API contract

## Architecture decisions

- Contract-first API: OpenAPI spec drives Zod validation schemas and React Query hooks via Orval codegen
- JWT stored in localStorage; `setAuthTokenGetter` wires the token into every API request via `customFetch`
- `lib/api-zod/src/index.ts` must only contain `export * from "./generated/api"` — orval overwrites this file
- Product price stored as `numeric` in DB, converted with `parseFloat` in route responses
- Inventory history table provides full audit trail for all stock changes and transfers

## Product

- **Auth** — Login / signup with role-based access (admin sees Users menu, managers don't)
- **Dashboard** — Fleet overview: total units, low-stock alerts, store-by-store breakdown, category pie chart, recent audit log
- **Products** — Full CRUD catalog of Titan watch models with SKU, brand, category, gender, price
- **Stores** — Manage chain locations with address, contact, and assigned manager
- **Inventory** — View/filter stock levels, add stock, transfer between stores, low-stock filter, audit log
- **Users** — Personnel management with role and store assignment (admin only visible in sidebar)

## Seed credentials

- Admin: `admin@titan.com` / `admin123`
- Manager: `rajesh@titan.com` / `manager123`
- Manager: `priya@titan.com` / `manager123`
- Manager: `arjun@titan.com` / `manager123`

## Gotchas

- Always run `pnpm --filter @workspace/api-spec run codegen` after changing `openapi.yaml`
- Always run `pnpm --filter @workspace/db run push` after changing schema files in `lib/db/src/schema/`
- Never add `schemas` to orval config — it creates duplicate exports in `lib/api-zod/src/index.ts`
- Deep import `@workspace/api-client-react/src/custom-fetch` doesn't work in browser — import `setAuthTokenGetter` from `@workspace/api-client-react` directly

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
