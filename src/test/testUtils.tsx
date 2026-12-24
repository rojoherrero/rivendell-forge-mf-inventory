import type { ReactNode } from "react";
import { render } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import type { AuthUser } from "forge_shell/auth";
import type { Material, Reservation, StockMovement } from "../api/materialsClient";
import { MockToastProvider, setMockAuthUser } from "./shellMocks";

export const STEWARD_USER: AuthUser = {
  id: "11111111-1111-1111-1111-111111111111",
  email: "elrond@rivendell.elf",
  display_name: "Elrond",
  roles: ["steward"],
  status: "active",
  created_at: "2026-12-13T10:00:00Z",
  updated_at: "2026-12-13T10:00:00Z",
};

export const PATRON_USER: AuthUser = {
  id: "55555555-5555-5555-5555-555555555555",
  email: "arwen@rivendell.elf",
  display_name: "Arwen",
  roles: ["patron"],
  status: "active",
  created_at: "2026-12-13T10:10:00Z",
  updated_at: "2026-12-13T10:10:00Z",
};

export const SAMPLE_MATERIAL: Material = {
  id: "33333333-3333-3333-3333-333333333333",
  code: "mithril_ingot",
  name: "Mithril Ingot",
  category: "metal",
  unit: "ingot",
  rarity: "legendary",
  available_qty: 20,
  reserved_qty: 2,
  low_stock_threshold: 5,
  low_stock: false,
  notes: "Refined true-silver from Khazad-dum.",
  created_at: "2026-12-13T10:00:00Z",
  updated_at: "2026-12-13T10:00:00Z",
};

export const LOW_STOCK_MATERIAL: Material = {
  id: "44444444-4444-4444-4444-444444444444",
  code: "noldorin_moonstone",
  name: "Noldorin Moonstone",
  category: "gem",
  unit: "shard",
  rarity: "rare",
  available_qty: 3,
  reserved_qty: 0,
  low_stock_threshold: 5,
  low_stock: true,
  notes: "Holds starlight for pommel inlays.",
  created_at: "2026-12-13T10:00:00Z",
  updated_at: "2026-12-13T10:00:00Z",
};

export const SAMPLE_MOVEMENT: StockMovement = {
  id: 101,
  material_id: SAMPLE_MATERIAL.id,
  movement_type: "restock",
  delta_available: 10,
  delta_reserved: 0,
  reason: "Caravan from Ered Luin",
  actor_id: STEWARD_USER.id,
  created_at: "2026-12-13T11:00:00Z",
};

export const SAMPLE_RESERVATION: Reservation = {
  id: "77777777-7777-7777-7777-777777777777",
  commission_id: "88888888-8888-8888-8888-888888888888",
  reservation_key: "comm-anduril-01",
  status: "reserved",
  reason: "Reforging shards of Narsil",
  items: [{ material_id: SAMPLE_MATERIAL.id, quantity: 2 }],
  created_at: "2026-12-13T12:00:00Z",
  updated_at: "2026-12-13T12:00:00Z",
};

export function jsonResp(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

export function renderRemote(
  ui: ReactNode,
  { user = STEWARD_USER }: { user?: AuthUser | null } = {},
) {
  setMockAuthUser(user);
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: 0 },
      mutations: { retry: false },
    },
  });
  return {
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>
        <MockToastProvider>
          <MemoryRouter>{ui}</MemoryRouter>
        </MockToastProvider>
      </QueryClientProvider>,
    ),
  };
}
