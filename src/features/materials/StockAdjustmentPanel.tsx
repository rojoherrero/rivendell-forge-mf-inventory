import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowDownUp } from "lucide-react";
import { extractApiError } from "forge_shell/api";
import { useToast } from "forge_shell/toast";
import { materialsClient, type Material } from "../../api/materialsClient";

export function StockAdjustmentPanel({
  material,
  onSuccess,
}: {
  material: Material;
  onSuccess: () => void;
}) {
  const { pushToast } = useToast();
  const queryClient = useQueryClient();

  const [movementType, setMovementType] = useState<"restock" | "adjustment">(
    "restock",
  );
  const [delta, setDelta] = useState(5);
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const adjustMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await materialsClient.POST(
        "/v1/materials/{material_id}/adjustments",
        {
          params: { path: { material_id: material.id } },
          body: {
            movement_type: movementType,
            delta,
            reason: reason.trim(),
          },
        },
      );
      if (error || !data) {
        throw new Error(extractApiError(error, "Failed to adjust stock").message);
      }
      return data;
    },
    onSuccess: (updated) => {
      setReason("");
      void queryClient.invalidateQueries({ queryKey: ["materials"] });
      void queryClient.invalidateQueries({
        queryKey: ["material-movements", material.id],
      });
      pushToast(
        "success",
        "Stock ledger updated",
        `${updated.name}: ${updated.available_qty} ${updated.unit} available`,
      );
      onSuccess();
    },
    onError: (err: Error) => setFormError(err.message),
  });

  function handleAdjust(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    adjustMutation.mutate();
  }

  return (
    <section className="rounded-xl border border-forge-border bg-forge-slate/45 p-4">
      <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-wider text-mithril-100 uppercase">
        <ArrowDownUp className="h-3.5 w-3.5 text-ember-400" />
        Restock / Stock Adjustment
      </h3>
      {formError && (
        <div
          role="alert"
          className="mb-3 rounded-lg border border-crimson-500/40 bg-crimson-500/10 px-3 py-2 text-xs text-crimson-400"
        >
          {formError}
        </div>
      )}
      <form onSubmit={handleAdjust} className="space-y-3">
        <div className="grid grid-cols-2 gap-2.5">
          <select
            aria-label="Movement type"
            value={movementType}
            onChange={(e) =>
              setMovementType(e.target.value as "restock" | "adjustment")
            }
            className="rounded-xl border border-forge-border bg-forge-void/80 px-3 py-2 text-xs text-mithril-50"
          >
            <option value="restock">Restock (+)</option>
            <option value="adjustment">Adjustment (+/-)</option>
          </select>
          <input
            aria-label="Quantity delta"
            type="number"
            required
            value={delta}
            onChange={(e) => setDelta(Number(e.target.value))}
            className="rounded-xl border border-forge-border bg-forge-void/80 px-3 py-2 font-mono text-sm text-mithril-50"
          />
        </div>
        <input
          aria-label="Adjustment reason"
          type="text"
          required
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Shipment from Ered Luin, audit recount..."
          className="w-full rounded-xl border border-forge-border bg-forge-void/80 px-3 py-2 text-xs text-mithril-50 placeholder:text-mithril-500 focus:border-ember-400 focus:outline-none"
        />
        <button
          type="submit"
          disabled={adjustMutation.isPending}
          className="w-full rounded-xl bg-gradient-to-r from-ember-500 to-ember-400 px-4 py-2 text-xs font-semibold text-forge-void hover:brightness-110 disabled:opacity-60"
        >
          {adjustMutation.isPending ? "Recording..." : "Record Movement"}
        </button>
      </form>
    </section>
  );
}
