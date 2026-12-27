import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StockAdjustmentPanel } from "./StockAdjustmentPanel";
import { jsonResp, renderRemote, SAMPLE_MATERIAL } from "../../test/testUtils";

describe("StockAdjustmentPanel", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("initializes defaults, submits trimmed payload with CSRF header, handles retry and pending state, invalidates queries, and resets reason", async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();
    let capturedBody: Record<string, unknown> | null = null;
    let resolvePending: ((res: Response) => void) | null = null;
    let attempt = 0;

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");
      if (url.pathname === `/v1/materials/${SAMPLE_MATERIAL.id}/adjustments`) {
        expect(req.headers.get("X-Forge-CSRF")).toBe("1");
        capturedBody = (await req.json()) as Record<string, unknown>;
        attempt += 1;
        if (attempt === 1) {
          return jsonResp(
            { code: "validation_error", message: "insufficient available stock" },
            409,
          );
        }
        return new Promise<Response>((resolve) => {
          resolvePending = resolve;
        });
      }
      return new Response("not found", { status: 404 });
    });

    const { queryClient } = renderRemote(
      <StockAdjustmentPanel material={SAMPLE_MATERIAL} onSuccess={onSuccess} />,
    );
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    let submitDefaultPrevented = false;
    const onDocSubmit = (event: SubmitEvent) => {
      submitDefaultPrevented = event.defaultPrevented;
    };
    document.addEventListener("submit", onDocSubmit);
    try {
      const movementSelect = screen.getByLabelText(/Movement type/i);
      const deltaInput = screen.getByLabelText(/Quantity delta/i);
      const reasonInput = screen.getByLabelText(/Adjustment reason/i);

      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(movementSelect).toHaveValue("restock");
      expect(deltaInput).toHaveValue(5);
      expect(reasonInput).toHaveValue("");

      await user.selectOptions(movementSelect, "adjustment");
      fireEvent.change(deltaInput, { target: { value: "-50" } });
      await user.type(reasonInput, "  Audit loss  ");
      await user.click(screen.getByRole("button", { name: "Record Movement" }));

      expect(submitDefaultPrevented).toBe(true);
      expect(capturedBody).toEqual({
        movement_type: "adjustment",
        delta: -50,
        reason: "Audit loss",
      });

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "insufficient available stock",
      );
      expect(onSuccess).not.toHaveBeenCalled();

      // Retry clears error immediately and shows pending label
      await user.click(screen.getByRole("button", { name: "Record Movement" }));
      await waitFor(() => {
        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
        expect(
          screen.getByRole("button", { name: "Recording..." }),
        ).toBeDisabled();
      });

      resolvePending!(jsonResp({ ...SAMPLE_MATERIAL, available_qty: 25 }));

      const toast = await screen.findByRole("status");
      expect(toast).toHaveAttribute("data-tone", "success");
      expect(toast).toHaveTextContent("Stock ledger updated");
      expect(toast).toHaveTextContent("Mithril Ingot: 25 ingot available");
      expect(reasonInput).toHaveValue("");
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["materials"] });
      expect(invalidateSpy).toHaveBeenCalledWith({
        queryKey: ["material-movements", SAMPLE_MATERIAL.id],
      });
      expect(onSuccess).toHaveBeenCalledTimes(1);
    } finally {
      document.removeEventListener("submit", onDocSubmit);
    }
  });

  it("shows fallback error message when adjustment API returns empty data without error payload", async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();

    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResp(null, 200));

    renderRemote(
      <StockAdjustmentPanel material={SAMPLE_MATERIAL} onSuccess={onSuccess} />,
    );
    await user.type(
      screen.getByLabelText(/Adjustment reason/i),
      "Recount shipment",
    );
    await user.click(screen.getByRole("button", { name: "Record Movement" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Failed to adjust stock",
    );
    expect(onSuccess).not.toHaveBeenCalled();
  });
});
