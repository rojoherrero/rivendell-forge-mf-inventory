import { afterEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MaterialsPage } from "../../pages/MaterialsPage";
import { CreateMaterialModal } from "./CreateMaterialModal";
import { MaterialDetailModal } from "./MaterialDetailModal";
import { ReservationsTable } from "./ReservationsTable";
import {
  jsonResp,
  LOW_STOCK_MATERIAL,
  PATRON_USER,
  renderRemote,
  SAMPLE_MATERIAL,
  SAMPLE_MOVEMENT,
  SAMPLE_RESERVATION,
  STEWARD_USER,
} from "../../test/testUtils";

describe("Inventory MFE — Materials feature components", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("registers a new material and surfaces API errors in CreateMaterialModal", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    let attempt = 0;

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");
      if (url.pathname === "/v1/materials" && req.method === "POST") {
        attempt += 1;
        if (attempt === 1) {
          return jsonResp(
            { code: "conflict", message: "material code already exists" },
            409,
          );
        }
        return jsonResp(SAMPLE_MATERIAL, 201);
      }
      return new Response("not found", { status: 404 });
    });

    renderRemote(<CreateMaterialModal onClose={onClose} />);

    await user.type(screen.getByLabelText(/Code/i), "galvorn_plate");
    await user.type(screen.getByLabelText(/Display Name/i), "Galvorn Plate");
    await user.selectOptions(screen.getByLabelText(/Category/i), "metal");
    await user.selectOptions(screen.getByLabelText(/Unit/i), "bar");
    await user.selectOptions(screen.getByLabelText(/Rarity/i), "legendary");
    await user.type(screen.getByLabelText(/Provenance/i), "Forged by Eol");

    await user.click(screen.getByRole("button", { name: /Create Material/i }));
    expect(
      await screen.findByText(/material code already exists/i),
    ).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: /Create Material/i }));
    expect(await screen.findByText(/Material registered/i)).toBeInTheDocument();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("renders movement ledger entries, records restock, and handles adjustment error in MaterialDetailModal", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    let adjustAttempt = 0;

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");

      if (url.pathname === `/v1/materials/${SAMPLE_MATERIAL.id}/movements`) {
        return jsonResp({
          items: [
            SAMPLE_MOVEMENT,
            {
              ...SAMPLE_MOVEMENT,
              id: 102,
              movement_type: "reserve",
              delta_available: -2,
              delta_reserved: 2,
              reason: "Reserved for Anduril",
            },
          ],
          total: 2,
        });
      }
      if (url.pathname === `/v1/materials/${SAMPLE_MATERIAL.id}/adjustments`) {
        expect(req.headers.get("X-Forge-CSRF")).toBe("1");
        adjustAttempt += 1;
        if (adjustAttempt === 1) {
          return jsonResp(
            { code: "validation_error", message: "insufficient available stock" },
            409,
          );
        }
        return jsonResp({ ...SAMPLE_MATERIAL, available_qty: 25 });
      }
      return new Response("not found", { status: 404 });
    });

    renderRemote(
      <MaterialDetailModal material={SAMPLE_MATERIAL} onClose={onClose} />,
      { user: STEWARD_USER },
    );

    const dialog = screen.getByRole("dialog", {
      name: /Material details for Mithril Ingot/i,
    });
    expect(dialog).toHaveAttribute("data-size", "detail");
    expect(screen.getByText("legendary")).toBeInTheDocument();

    expect(
      await screen.findByText("Caravan from Ered Luin"),
    ).toBeInTheDocument();
    expect(screen.getByText("+10 avail")).toBeInTheDocument();
    expect(screen.getByText("-2 avail")).toBeInTheDocument();
    expect(screen.getByText("+2 res")).toBeInTheDocument();

    await user.selectOptions(
      screen.getByLabelText(/Movement type/i),
      "adjustment",
    );
    await user.clear(screen.getByLabelText(/Quantity delta/i));
    await user.type(screen.getByLabelText(/Quantity delta/i), "-50");
    await user.type(screen.getByLabelText(/Adjustment reason/i), "Audit loss");
    await user.click(screen.getByRole("button", { name: /Record Movement/i }));

    expect(
      await screen.findByText(/insufficient available stock/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Record Movement/i }));
    expect(await screen.findByText(/Stock ledger updated/i)).toBeInTheDocument();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("shows read-only Vault Summary and hides staff forms and ledger for patron users in MaterialDetailModal", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    const first = renderRemote(
      <MaterialDetailModal material={SAMPLE_MATERIAL} onClose={onClose} />,
      { user: PATRON_USER },
    );

    expect(await screen.findByText(SAMPLE_MATERIAL.notes)).toBeInTheDocument();
    expect(screen.getByText(/Vault Summary/i)).toBeInTheDocument();
    expect(screen.getByText(/In Stock/i)).toBeInTheDocument();
    expect(screen.getByText("22 ingot")).toBeInTheDocument();
    expect(
      screen.queryByText(/Restock \/ Stock Adjustment/i),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Stock Movement Ledger/i),
    ).not.toBeInTheDocument();
    first.unmount();

    renderRemote(
      <MaterialDetailModal material={LOW_STOCK_MATERIAL} onClose={onClose} />,
      { user: PATRON_USER },
    );
    expect(screen.getByText(/Low Stock/i)).toBeInTheDocument();
    expect(screen.getByText("3 shard")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("shows movement ledger and read-only Vault Summary for smith users in MaterialDetailModal", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");
      if (url.pathname === `/v1/materials/${SAMPLE_MATERIAL.id}/movements`) {
        return jsonResp({ items: [SAMPLE_MOVEMENT], total: 1 });
      }
      return new Response("not found", { status: 404 });
    });

    renderRemote(
      <MaterialDetailModal material={SAMPLE_MATERIAL} onClose={vi.fn()} />,
      {
        user: {
          ...PATRON_USER,
          id: "66666666-6666-6666-6666-666666666666",
          display_name: "Celebrimbor",
          roles: ["smith"],
        },
      },
    );

    expect(
      await screen.findByText("Caravan from Ered Luin"),
    ).toBeInTheDocument();
    expect(screen.getByText(/Stock Movement Ledger/i)).toBeInTheDocument();
    expect(screen.getByText(/Vault Summary/i)).toBeInTheDocument();
    expect(
      screen.queryByText(/Restock \/ Stock Adjustment/i),
    ).not.toBeInTheDocument();
  });

  it("renders loading, empty, and populated states in ReservationsTable", () => {
    const { rerender } = renderRemote(
      <ReservationsTable isLoading={true} reservations={[]} />,
    );
    expect(document.querySelector(".animate-pulse")).toBeInTheDocument();

    rerender(<ReservationsTable isLoading={false} reservations={[]} />);
    expect(
      screen.getByText(/No stock reservations recorded yet/i),
    ).toBeInTheDocument();

    rerender(
      <ReservationsTable
        isLoading={false}
        reservations={[SAMPLE_RESERVATION]}
      />,
    );
    expect(screen.getByText("comm-anduril-01")).toBeInTheDocument();
    expect(screen.getByText("1 item(s)")).toBeInTheDocument();
    expect(screen.getByText("Reforging shards of Narsil")).toBeInTheDocument();
  });

  it("filters materials by search/category/rarity, switches to reservations tab, and opens register/detail overlays", async () => {
    const user = userEvent.setup();

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");

      if (url.pathname === "/v1/materials") {
        return jsonResp({
          items: [SAMPLE_MATERIAL, LOW_STOCK_MATERIAL],
          total: 2,
        });
      }
      if (url.pathname === "/v1/materials/reservations") {
        return jsonResp({ items: [SAMPLE_RESERVATION], total: 1 });
      }
      if (url.pathname === `/v1/materials/${LOW_STOCK_MATERIAL.id}/movements`) {
        return jsonResp({ items: [], total: 0 });
      }
      return new Response("not found", { status: 404 });
    });

    renderRemote(<MaterialsPage />, { user: STEWARD_USER });

    expect(await screen.findByText("Mithril Ingot")).toBeInTheDocument();
    expect(screen.getByText("Raw Stock Ledger")).toBeInTheDocument();
    expect(screen.queryByText(/Swift \+ gRPC/i)).not.toBeInTheDocument();
    expect(screen.getByText("Noldorin Moonstone")).toBeInTheDocument();

    await user.type(
      screen.getByPlaceholderText(/Search mithril/i),
      "nonexistent-ore",
    );
    expect(screen.getByText("No materials found")).toBeInTheDocument();

    await user.clear(screen.getByPlaceholderText(/Search mithril/i));
    expect(screen.getByText("Mithril Ingot")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /1 Low Stock/i }));
    await user.selectOptions(screen.getByLabelText(/Filter by category/i), "gem");
    await user.selectOptions(screen.getByLabelText(/Filter by rarity/i), "rare");

    // Open detail modal
    await user.click(screen.getByRole("button", { name: /Noldorin Moonstone/i }));
    expect(
      await screen.findByRole("dialog", {
        name: /Material details for Noldorin Moonstone/i,
      }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Close modal/i }));

    // Open Register Material modal
    await user.click(screen.getByRole("button", { name: /Register Material/i }));
    expect(
      screen.getByRole("dialog", { name: /Register new material/i }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Close modal/i }));

    // Switch to Reservations tab
    await user.click(screen.getByRole("button", { name: /Reservations/i }));
    expect(await screen.findByText("comm-anduril-01")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Refresh/i }));
  });
});
