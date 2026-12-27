import { afterEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MaterialDetailModal } from "./MaterialDetailModal";
import {
  jsonResp,
  LOW_STOCK_MATERIAL,
  PATRON_USER,
  renderRemote,
  SAMPLE_MATERIAL,
  SAMPLE_MOVEMENT,
  STEWARD_USER,
} from "../../test/testUtils";

describe("MaterialDetailModal", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders steward modal metadata, loading skeleton, signed deltas (hiding zero deltas), and staff adjustment panel", async () => {
    let resolveMovements: ((res: Response) => void) | null = null;
    const capturedParams: URLSearchParams[] = [];

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");
      if (url.pathname === `/v1/materials/${SAMPLE_MATERIAL.id}/movements`) {
        capturedParams.push(url.searchParams);
        return new Promise<Response>((resolve) => {
          resolveMovements = resolve;
        });
      }
      return new Response("not found", { status: 404 });
    });

    const { queryClient } = renderRemote(
      <MaterialDetailModal material={SAMPLE_MATERIAL} onClose={vi.fn()} />,
      { user: STEWARD_USER },
    );

    const dialog = screen.getByRole("dialog", {
      name: /Material details for Mithril Ingot/i,
    });
    expect(dialog).toHaveAttribute("data-size", "detail");
    expect(screen.getByText("legendary")).toBeInTheDocument();
    expect(screen.getByText("mithril_ingot · metal (ingot)")).toBeInTheDocument();
    expect(screen.getByText(SAMPLE_MATERIAL.notes)).toBeInTheDocument();
    expect(screen.getByText(/Restock \/ Stock Adjustment/i)).toBeInTheDocument();
    expect(document.querySelector(".animate-pulse")).toBeInTheDocument();
    expect(
      screen.queryByText(/No ledger movements recorded/i),
    ).not.toBeInTheDocument();

    await waitFor(() => expect(resolveMovements).not.toBeNull());
    resolveMovements!(
      jsonResp({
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
          {
            ...SAMPLE_MOVEMENT,
            id: 103,
            movement_type: "consume",
            delta_available: 0,
            delta_reserved: -1,
            reason: "Forged hilt",
          },
        ],
        total: 3,
      }),
    );

    expect(
      await screen.findByText("Caravan from Ered Luin"),
    ).toBeInTheDocument();
    expect(capturedParams[0]?.get("limit")).toBe("25");
    expect(capturedParams[0]?.get("offset")).toBe("0");
    expect(
      queryClient.getQueryData(["material-movements", SAMPLE_MATERIAL.id]),
    ).toBeDefined();

    expect(screen.getByText("+10 avail")).toBeInTheDocument();
    expect(screen.getByText("-2 avail")).toBeInTheDocument();
    expect(screen.getByText("+2 res")).toBeInTheDocument();
    expect(screen.getByText("-1 res")).toBeInTheDocument();
    expect(screen.queryByText(/^[+]?0 avail$/)).not.toBeInTheDocument();
    expect(screen.queryByText(/^[+]?0 res$/)).not.toBeInTheDocument();
  });

  it("renders empty movement state and hides notes box when notes are empty", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      jsonResp({ items: [], total: 0 }),
    );

    renderRemote(
      <MaterialDetailModal
        material={{ ...SAMPLE_MATERIAL, notes: "" }}
        onClose={vi.fn()}
      />,
      { user: STEWARD_USER },
    );

    expect(
      await screen.findByText("No ledger movements recorded."),
    ).toBeInTheDocument();
    const dialog = screen.getByRole("dialog");
    expect(
      Array.from(dialog.querySelectorAll("p")).every(
        (p) => (p.textContent ?? "").trim() !== "",
      ),
    ).toBe(true);
  });

  it("surfaces fallback error in movement ledger query when API returns empty data and renders empty fallback", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResp(null, 200));

    const { queryClient } = renderRemote(
      <MaterialDetailModal material={SAMPLE_MATERIAL} onClose={vi.fn()} />,
      { user: STEWARD_USER },
    );

    await waitFor(() => {
      const state = queryClient.getQueryState([
        "material-movements",
        SAMPLE_MATERIAL.id,
      ]);
      expect(state?.status).toBe("error");
      expect((state?.error as Error | null)?.message).toBe(
        "Failed to load movement ledger",
      );
    });
    expect(
      screen.getByText("No ledger movements recorded."),
    ).toBeInTheDocument();
  });

  it("shows read-only Vault Summary, skips movement fetch, and dismisses on Escape for patron users", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const first = renderRemote(
      <MaterialDetailModal material={SAMPLE_MATERIAL} onClose={onClose} />,
      { user: PATRON_USER },
    );

    expect(screen.getByText(/Vault Summary/i)).toBeInTheDocument();
    expect(screen.getByText(/In Stock/i)).toBeInTheDocument();
    expect(screen.getByText("22 ingot")).toBeInTheDocument();
    expect(
      screen.queryByText(/Restock \/ Stock Adjustment/i),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Stock Movement Ledger/i),
    ).not.toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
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

  it("shows movement ledger and read-only Vault Summary for smith users", async () => {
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
});
