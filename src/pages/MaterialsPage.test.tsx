import { afterEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MaterialsPage } from "./MaterialsPage";
import {
  jsonResp,
  LOW_STOCK_MATERIAL,
  PATRON_USER,
  renderRemote,
  SAMPLE_MATERIAL,
  SAMPLE_RESERVATION,
  STEWARD_USER,
} from "../test/testUtils";

describe("MaterialsPage", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders 3 loading skeletons, executes filter/search queries, toggles low stock, and manages modals & tabs", async () => {
    const user = userEvent.setup();
    const materialRequests: URLSearchParams[] = [];
    const reservationRequests: URLSearchParams[] = [];
    let resolveInitial: ((res: Response) => void) | null = null;

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");

      if (url.pathname === "/v1/materials") {
        materialRequests.push(url.searchParams);
        if (materialRequests.length === 1) {
          return new Promise<Response>((resolve) => {
            resolveInitial = resolve;
          });
        }
        return jsonResp({
          items: [SAMPLE_MATERIAL, LOW_STOCK_MATERIAL],
          total: 2,
        });
      }
      if (url.pathname === "/v1/materials/reservations") {
        reservationRequests.push(url.searchParams);
        return jsonResp({ items: [SAMPLE_RESERVATION], total: 1 });
      }
      if (url.pathname === `/v1/materials/${LOW_STOCK_MATERIAL.id}/movements`) {
        return jsonResp({ items: [], total: 0 });
      }
      return new Response("not found", { status: 404 });
    });

    const { queryClient } = renderRemote(<MaterialsPage />, {
      user: STEWARD_USER,
    });

    // Initial loading skeleton renders 3 placeholder cards
    expect(document.querySelectorAll(".animate-pulse")).toHaveLength(3);
    expect(reservationRequests).toHaveLength(0);

    await waitFor(() => expect(resolveInitial).not.toBeNull());
    resolveInitial!(
      jsonResp({ items: [SAMPLE_MATERIAL, LOW_STOCK_MATERIAL], total: 2 }),
    );

    expect(await screen.findByText("Mithril Ingot")).toBeInTheDocument();
    expect(screen.getByText("Raw Stock Ledger")).toBeInTheDocument();
    expect(screen.getByText("Noldorin Moonstone")).toBeInTheDocument();

    // Verify initial query params and React Query cache key
    expect(materialRequests[0]?.get("category")).toBeNull();
    expect(materialRequests[0]?.get("rarity")).toBeNull();
    expect(materialRequests[0]?.get("low_stock")).toBeNull();
    expect(materialRequests[0]?.get("limit")).toBe("100");
    expect(materialRequests[0]?.get("offset")).toBe("0");
    expect(
      queryClient.getQueryData([
        "materials",
        { categoryFilter: "", rarityFilter: "", lowStockOnly: false },
      ]),
    ).toBeDefined();

    // Search filters by trimmed case-insensitive name, code, and notes independently
    const searchInput = screen.getByPlaceholderText(/Search mithril/i);
    await user.type(searchInput, "  MITHRIL  ");
    expect(screen.getByText("Mithril Ingot")).toBeInTheDocument();
    expect(screen.queryByText("Noldorin Moonstone")).not.toBeInTheDocument();

    await user.clear(searchInput);
    await user.type(searchInput, "  NOLDORIN_MOONSTONE  ");
    expect(screen.getByText("Noldorin Moonstone")).toBeInTheDocument();
    expect(screen.queryByText("Mithril Ingot")).not.toBeInTheDocument();

    await user.clear(searchInput);
    await user.type(searchInput, "  POMMEL  ");
    expect(screen.getByText("Noldorin Moonstone")).toBeInTheDocument();
    expect(screen.queryByText("Mithril Ingot")).not.toBeInTheDocument();

    await user.clear(searchInput);
    await user.type(searchInput, "nonexistent-ore");
    expect(screen.getByText("No materials found")).toBeInTheDocument();
    await user.clear(searchInput);

    // Filter controls & low stock toggle on and back off
    await user.selectOptions(screen.getByLabelText(/Filter by category/i), "gem");
    await user.selectOptions(screen.getByLabelText(/Filter by rarity/i), "rare");
    await user.click(screen.getByRole("button", { name: /1 Low Stock/i }));

    await waitFor(() => {
      const latest = materialRequests[materialRequests.length - 1];
      expect(latest?.get("category")).toBe("gem");
      expect(latest?.get("rarity")).toBe("rare");
      expect(latest?.get("low_stock")).toBe("true");
    });
    expect(
      queryClient.getQueryData([
        "materials",
        { categoryFilter: "gem", rarityFilter: "rare", lowStockOnly: true },
      ]),
    ).toBeDefined();

    await user.click(screen.getByRole("button", { name: /1 Low Stock/i }));
    await waitFor(() => {
      const latest = materialRequests[materialRequests.length - 1];
      expect(latest?.get("low_stock")).toBeNull();
    });

    // Refresh on catalog tab refetches materials ONLY (not reservations)
    const countBeforeRefresh = materialRequests.length;
    await user.click(screen.getByRole("button", { name: /Refresh/i }));
    await waitFor(() => {
      expect(materialRequests.length).toBeGreaterThan(countBeforeRefresh);
    });
    expect(reservationRequests).toHaveLength(0);

    // Open and close detail modal
    await user.click(screen.getByRole("button", { name: /Noldorin Moonstone/i }));
    expect(
      await screen.findByRole("dialog", {
        name: /Material details for Noldorin Moonstone/i,
      }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Close modal/i }));
    expect(
      screen.queryByRole("dialog", {
        name: /Material details for Noldorin Moonstone/i,
      }),
    ).not.toBeInTheDocument();

    // Open and close Register Material modal
    await user.click(screen.getByRole("button", { name: /Register Material/i }));
    expect(
      screen.getByRole("dialog", { name: /Register new material/i }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Close modal/i }));
    expect(
      screen.queryByRole("dialog", { name: /Register new material/i }),
    ).not.toBeInTheDocument();

    // Switch to Reservations tab, verify query params & cache key, refresh refetches both
    await user.click(screen.getByRole("button", { name: /Reservations/i }));
    expect(await screen.findByText("comm-anduril-01")).toBeInTheDocument();
    expect(reservationRequests).toHaveLength(1);
    expect(reservationRequests[0]?.get("limit")).toBe("100");
    expect(reservationRequests[0]?.get("offset")).toBe("0");
    expect(queryClient.getQueryData(["material-reservations"])).toBeDefined();

    const matBeforeTabRefresh = materialRequests.length;
    await user.click(screen.getByRole("button", { name: /Refresh/i }));
    await waitFor(() => {
      expect(materialRequests.length).toBeGreaterThan(matBeforeTabRefresh);
      expect(reservationRequests.length).toBeGreaterThan(1);
    });

    // Switch back to Stock Catalog tab
    await user.click(screen.getByRole("button", { name: /Stock Catalog/i }));
    expect(await screen.findByText("Mithril Ingot")).toBeInTheDocument();
    expect(screen.queryByText("comm-anduril-01")).not.toBeInTheDocument();
  });

  it("hides staff tabs, register button, and low-stock badge for patrons when no items are low stock", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResp({ items: [SAMPLE_MATERIAL], total: 1 }),
    );

    renderRemote(<MaterialsPage />, { user: PATRON_USER });

    expect(await screen.findByText("Mithril Ingot")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Low Stock/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Register Material/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Reservations/i }),
    ).not.toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("renders error alert with fallback message when materials API returns empty data", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResp(null, 200));

    renderRemote(<MaterialsPage />, { user: STEWARD_USER });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Failed to load materials vault",
    );
  });

  it("handles missing items arrays and reservations API errors gracefully", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");
      if (url.pathname === "/v1/materials") {
        return jsonResp({ total: 0 });
      }
      if (url.pathname === "/v1/materials/reservations") {
        return jsonResp(null, 200);
      }
      return new Response("not found", { status: 404 });
    });

    const { queryClient } = renderRemote(<MaterialsPage />, {
      user: STEWARD_USER,
    });

    expect(await screen.findByText("No materials found")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Reservations/i }));
    await waitFor(() => {
      const state = queryClient.getQueryState(["material-reservations"]);
      expect(state?.status).toBe("error");
      expect((state?.error as Error | null)?.message).toBe(
        "Failed to load reservations",
      );
    });
    expect(
      screen.getByText(/No stock reservations recorded yet/i),
    ).toBeInTheDocument();
  });
});
