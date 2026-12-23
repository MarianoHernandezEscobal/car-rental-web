"use client";

import Link from "next/link";
import { Suspense } from "react";
import { RangeFilter, rangeQuery, SummaryStats, useRange } from "@/components/report";
import { Alert, Empty, Loading, PageHeader, Table, Td } from "@/components/ui";
import { api } from "@/lib/api";
import { money } from "@/lib/format";
import type { VehiclesReport } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function ReportsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Report />
    </Suspense>
  );
}

function Report() {
  const [range, setRange] = useRange();
  const { data, error } = useApi(() => api.get<VehiclesReport>("/reports/vehicles", range), [range.from, range.to]);

  return (
    <>
      <PageHeader title="Reportes" subtitle="Ganancia por auto. Tocá un auto para ver el detalle." />
      <RangeFilter range={range} onChange={setRange} excelPath="/reports/vehicles/excel" />
      {error ? (
        <Alert>{error}</Alert>
      ) : !data ? (
        <Loading />
      ) : (
        <>
          <SummaryStats summary={data.totals} currency={data.currency} />
          {data.vehicles.length === 0 ? (
            <Empty>No hay vehículos para mostrar.</Empty>
          ) : (
            <Table head={["Vehículo", "Alquileres", "Días", "Por alquiler", "Otros cargos", "Gastos", "Ganancia", "Falta cobrar"]}>
              {data.vehicles.map(({ vehicle: v, summary: s }) => (
                <tr key={v.id} className="hover:bg-slate-50">
                  <Td>
                    <Link href={`/reportes/${v.id}${rangeQuery(range)}`} className="font-medium hover:underline">
                      {v.brand} {v.model}
                    </Link>{" "}
                    <span className="text-slate-500">· {v.plate}</span>
                  </Td>
                  <Td>{s.rentals}</Td>
                  <Td>{s.days}</Td>
                  <Td className="whitespace-nowrap">{money(s.rentalAmount, data.currency)}</Td>
                  <Td className="whitespace-nowrap">{money(s.otherCharges, data.currency)}</Td>
                  <Td className="whitespace-nowrap">{money(s.expenses, data.currency)}</Td>
                  <Td className={`whitespace-nowrap font-semibold ${s.profit < 0 ? "text-red-600" : ""}`}>{money(s.profit, data.currency)}</Td>
                  <Td className="whitespace-nowrap">{money(s.owed, data.currency)}</Td>
                </tr>
              ))}
            </Table>
          )}
        </>
      )}
    </>
  );
}
