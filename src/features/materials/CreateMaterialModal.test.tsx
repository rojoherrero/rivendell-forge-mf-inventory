import { afterEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CreateMaterialModal } from "./CreateMaterialModal";
import { jsonResp, renderRemote, SAMPLE_MATERIAL } from "../../test/testUtils";

describe("CreateMaterialModal", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("initializes defaults, submits trimmed payload, shows pending state, invalidates cache, and pushes success toast", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    let capturedBody: Record<string, unknown> | null = null;
    let resolvePending: ((res: Response) => void) | null = null;
    let attempt = 0;

    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const req = input instanceof Request ? input : new Request(input);
      const url = new URL(req.url, "http://localhost:8080");
      if (url.pathname === "/v1/materials" && req.method === "POST") {
        capturedBody = (await req.json()) as Record<string, unknown>;
        attempt += 1;
        if (attempt === 1) {
          return jsonResp(
            { code: "conflict", message: "material code already exists" },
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
      <CreateMaterialModal onClose={onClose} />,
    );
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    let submitDefaultPrevented = false;
    const onDocSubmit = (event: SubmitEvent) => {
      submitDefaultPrevented = event.defaultPrevented;
    };
    document.addEventListener("submit", onDocSubmit);
    try {
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(screen.getByLabelText(/Code/i)).toHaveValue("");
      expect(screen.getByLabelText(/Display Name/i)).toHaveValue("");
      expect(screen.getByLabelText(/Category/i)).toHaveValue("metal");
      expect(screen.getByLabelText(/Unit/i)).toHaveValue("ingot");
      expect(screen.getByLabelText(/Rarity/i)).toHaveValue("rare");
      expect(screen.getByLabelText(/Initial Qty/i)).toHaveValue(10);
      expect(screen.getByLabelText(/Low Stock Threshold/i)).toHaveValue(5);
      expect(screen.getByLabelText(/Provenance/i)).toHaveValue("");

      await user.type(screen.getByLabelText(/Code/i), "  galvorn_plate  ");
      await user.type(
        screen.getByLabelText(/Display Name/i),
        "  Galvorn Plate  ",
      );
      await user.selectOptions(screen.getByLabelText(/Category/i), "gem");
      await user.selectOptions(screen.getByLabelText(/Unit/i), "bar");
      await user.selectOptions(screen.getByLabelText(/Rarity/i), "legendary");
      await user.clear(screen.getByLabelText(/Initial Qty/i));
      await user.type(screen.getByLabelText(/Initial Qty/i), "25");
      await user.clear(screen.getByLabelText(/Low Stock Threshold/i));
      await user.type(screen.getByLabelText(/Low Stock Threshold/i), "8");
      await user.type(screen.getByLabelText(/Provenance/i), "  Forged by Eol  ");

      await user.click(screen.getByRole("button", { name: "Create Material" }));
      expect(submitDefaultPrevented).toBe(true);
      expect(capturedBody).toEqual({
        code: "galvorn_plate",
        name: "Galvorn Plate",
        category: "gem",
        unit: "bar",
        rarity: "legendary",
        initial_qty: 25,
        low_stock_threshold: 8,
        notes: "Forged by Eol",
      });

      expect(await screen.findByRole("alert")).toHaveTextContent(
        "material code already exists",
      );
      expect(onClose).not.toHaveBeenCalled();

      // Retry clears previous error immediately and displays pending label
      await user.click(screen.getByRole("button", { name: "Create Material" }));
      await waitFor(() => {
        expect(screen.queryByRole("alert")).not.toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Saving..." })).toBeDisabled();
      });

      resolvePending!(jsonResp(SAMPLE_MATERIAL, 201));

      const toast = await screen.findByRole("status");
      expect(toast).toHaveAttribute("data-tone", "success");
      expect(toast).toHaveTextContent("Material registered");
      expect(toast).toHaveTextContent("Mithril Ingot (20 ingot)");
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: ["materials"] });
      expect(onClose).toHaveBeenCalledTimes(1);
    } finally {
      document.removeEventListener("submit", onDocSubmit);
    }
  });

  it("shows fallback error message when create API returns empty data without error payload", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    vi.spyOn(globalThis, "fetch").mockResolvedValue(jsonResp(null, 200));

    renderRemote(<CreateMaterialModal onClose={onClose} />);
    await user.type(screen.getByLabelText(/Code/i), "mithril_dust");
    await user.type(screen.getByLabelText(/Display Name/i), "Mithril Dust");
    await user.click(screen.getByRole("button", { name: "Create Material" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Failed to create material",
    );
    expect(onClose).not.toHaveBeenCalled();
  });
});
