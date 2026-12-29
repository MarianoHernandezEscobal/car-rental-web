"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { localDay, money } from "@/lib/format";
import type { ReportSummary } from "@/lib/types";
import { Alert, Button, Input } from "./ui";

export type Range = { from: string; to: string };

const thisMonth = (): Range => ({ from: `${localDay().slice(0, 8)}01`, to: localDay() });

/** Período del reporte: el del link si viene (vacío = todo el historial); si no, el mes en curso. */
export function useRange() {
  const params = useSearchParams();
  return useState<Range>(() =>
    params.has("from") || params.has("to") ? { from: params.get("from") ?? "", to: params.get("to") ?? "" } : thisMonth(),
  );
}

export const rangeQuery = (r: Range) => `?${new URLSearchParams(r)}`;

export function RangeFilter({ range, onChange, excelPath }: { range: Range; onChange: (r: Range) => void; excelPath: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function download() {
    setBusy(true);
    setError(null);
    try {
      await api.download(excelPath, range);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mb-4 flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <label className="flex min-w-0 flex-col gap-1 text-sm text-slate-600 sm:flex-row sm:items-center">
          Desde <Input type="date" className="sm:w-auto" value={range.from} onChange={(e) => onChange({ ...range, from: e.target.value })} />
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-sm text-slate-600 sm:flex-row sm:items-center">
          Hasta <Input type="date" className="sm:w-auto" value={range.to} onChange={(e) => onChange({ ...range, to: e.target.value })} />
        </label>
        <Button variant="ghost" onClick={() => onChange(thisMonth())}>
          Este mes
        </Button>
        <Button variant="ghost" onClick={() => onChange({ from: "", to: "" })}>
          Todo
        </Button>
        <Button variant="secondary" className="col-span-2 sm:ml-auto" onClick={download} loading={busy}>
          Descargar Excel
        </Button>
      </div>
      {error && <Alert>{error}</Alert>}
    </div>
  );
}

export function SummaryStats({ summary: s, currency }: { summary: ReportSummary; currency: string }) {
  const stats: [string, string, string?][] = [
    ["Ganancia", money(s.profit, currency), s.profit < 0 ? "text-red-600" : "text-emerald-700"],
    ["Alquileres", `${s.rentals} (${s.days} día${s.days === 1 ? "" : "s"})`],
    ["Por alquiler", money(s.rentalAmount, currency)],
    ["Otros cargos", money(s.otherCharges, currency)],
    ["Gastos", money(s.expenses, currency)],
    ["Peajes", money(s.tolls, currency)],
    ["Cobrado", money(s.paid, currency)],
    ["Falta cobrar", money(s.owed, currency)],
  ];
  return (
    <div className="mb-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([label, value, className]) => (
          <div key={label} className="rounded-lg border border-slate-200 bg-white p-3 sm:p-4">
            <p className="text-xs uppercase text-slate-500">{label}</p>
            <p className={`mt-1 text-lg sm:text-xl font-semibold ${className ?? ""}`}>{value}</p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-slate-500">
        Ganancia = alquiler + otros cargos − gastos del auto. Los peajes no suman. Cuentan los alquileres entregados en el período, aunque falte cobrarlos.
      </p>
    </div>
  );
}
