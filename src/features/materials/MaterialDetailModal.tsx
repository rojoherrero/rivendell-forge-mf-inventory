import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Package } from "lucide-react";
import { extractApiError } from "forge_shell/api";
import { useAuth } from "forge_shell/auth";
import { ModalShell } from "forge_shell/ui";
import {
  materialsClient,
  type Material,
  type StockMovement,
} from "../../api/materialsClient";
import { RARITY_BADGE } from "./constants";
import { StockAdjustmentPanel } from "./StockAdjustmentPanel";

function formatSignedDelta(delta: number): string {
  return delta > 0 ? `+${delta}` : String(delta);
}

function MovementLedgerSection({
  isLoading,
  movements,
}: {
  isLoading: boolean;
  movements: StockMovement[];
}) {
  if (isLoading) {
    return <div className="h-24 animate-pulse rounded-xl bg-forge-slate/50" />;
  }
  if (movements.length === 0) {
    return <p className="text-xs text-mithril-500">No ledger movements recorded.</p>;
  }
  return (
    <div className="space-y-2">
      {movements.map((mv) => (
        <div
          key={mv.id}
          className="flex items-center justify-between rounded-xl border border-forge-border/70 bg-forge-void/60 px-3.5 py-2.5 text-xs"
        >
          <div>
            <span className="font-mono font-semibold text-mithril-100 uppercase">
              {mv.movement_type}
            </span>
            <p className="mt-0.5 text-mithril-300">{mv.reason}</p>
          </div>
          <div className="text-right font-mono">
            {mv.delta_available !== 0 && (
              <span
                className={
                  mv.delta_available > 0 ? "text-lorien-400" : "text-crimson-400"
                }
              >
                {formatSignedDelta(mv.delta_available)} avail
              </span>
            )}
            {mv.delta_reserved !== 0 && (
              <p className="text-ember-300">
                {formatSignedDelta(mv.delta_reserved)} res
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function MaterialSummaryPanel({ material }: { material: Material }) {
  const totalStock = material.available_qty + material.reserved_qty;

  return (
    <section className="rounded-xl border border-forge-border bg-forge-slate/45 p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-xs font-semibold tracking-wider text-mithril-100 uppercase">
          <Package className="h-3.5 w-3.5 text-ember-400" />
          Vault Summary
        </h3>
        {material.low_stock ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-ember-400/40 bg-ember-500/15 px-2 py-0.5 text-[11px] font-medium text-ember-300">
            <AlertTriangle className="h-3 w-3" />
            Low Stock
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full border border-lorien-500/35 bg-lorien-500/10 px-2 py-0.5 text-[11px] font-medium text-lorien-400">
            <CheckCircle2 className="h-3 w-3" />
            In Stock
          </span>
        )}
      </div>

      <dl className="space-y-2 text-xs">
        <div className="flex items-center justify-between border-b border-forge-border/50 pb-1.5">
          <dt className="text-mithril-400">Vault Code</dt>
          <dd className="font-mono text-mithril-100">{material.code}</dd>
        </div>
        <div className="flex items-center justify-between border-b border-forge-border/50 pb-1.5">
          <dt className="text-mithril-400">Category</dt>
          <dd className="capitalize text-mithril-100">{material.category}</dd>
        </div>
        <div className="flex items-center justify-between border-b border-forge-border/50 pb-1.5">
          <dt className="text-mithril-400">Total On Hand</dt>
          <dd className="font-mono text-mithril-100">
            {totalStock} {material.unit}
          </dd>
        </div>
        <div className="flex items-center justify-between">
          <dt className="text-mithril-400">Rarity Tier</dt>
          <dd className="capitalize text-mithril-100">{material.rarity}</dd>
        </div>
      </dl>

      <p className="mt-3 text-[11px] leading-relaxed text-mithril-400">
        Stock restocks and adjustments are restricted to Stewards and Master
        Smiths.
      </p>
    </section>
  );
}

export function MaterialDetailModal({
  material,
  onClose,
}: {
  material: Material;
  onClose: () => void;
}) {
  const { canManageProfiles, isSteward, isWorker } = useAuth();
  const isStaff = isSteward || isWorker;

  const movementsQuery = useQuery({
    queryKey: ["material-movements", material.id],
    enabled: isStaff,
    queryFn: async () => {
      const { data, error } = await materialsClient.GET(
        "/v1/materials/{material_id}/movements",
        {
          params: {
            path: { material_id: material.id },
            query: { limit: 25, offset: 0 },
          },
        },
      );
      if (error || !data) {
        throw new Error(
          extractApiError(error, "Failed to load movement ledger").message,
        );
      }
      return data;
    },
  });

  return (
    <ModalShell
      ariaLabel={`Material details for ${material.name}`}
      title={material.name}
      titleAdornment={
        <span
          className={`rounded-md border px-2 py-0.5 text-xs font-medium capitalize ${RARITY_BADGE[material.rarity]}`}
        >
          {material.rarity}
        </span>
      }
      subtitle={`${material.code} · ${material.category} (${material.unit})`}
      size="detail"
      onClose={onClose}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.35fr_1fr]">
        <div className="space-y-5">
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-forge-border bg-forge-slate/60 p-3.5 text-center">
              <p className="text-[11px] text-mithril-500 uppercase">Available</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-lorien-400">
                {material.available_qty}
              </p>
            </div>
            <div className="rounded-xl border border-forge-border bg-forge-slate/60 p-3.5 text-center">
              <p className="text-[11px] text-mithril-500 uppercase">Reserved</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-ember-300">
                {material.reserved_qty}
              </p>
            </div>
            <div className="rounded-xl border border-forge-border bg-forge-slate/60 p-3.5 text-center">
              <p className="text-[11px] text-mithril-500 uppercase">Threshold</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-mithril-100">
                {material.low_stock_threshold}
              </p>
            </div>
          </div>

          {material.notes && (
            <p className="rounded-xl border border-forge-border/70 bg-forge-void/50 p-3.5 text-sm leading-relaxed text-mithril-300">
              {material.notes}
            </p>
          )}

          {isStaff && (
            <section>
              <h3 className="mb-3 text-xs font-semibold tracking-wider text-mithril-300 uppercase">
                Stock Movement Ledger
              </h3>
              <MovementLedgerSection
                isLoading={movementsQuery.isLoading}
                movements={movementsQuery.data?.items ?? []}
              />
            </section>
          )}
        </div>

        <div className="space-y-4">
          {canManageProfiles ? (
            <StockAdjustmentPanel material={material} onSuccess={onClose} />
          ) : (
            <MaterialSummaryPanel material={material} />
          )}
        </div>
      </div>
    </ModalShell>
  );
}
