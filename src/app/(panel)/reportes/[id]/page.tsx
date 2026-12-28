"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense } from "react";
import { RangeFilter, rangeQuery, SummaryStats, useRange } from "@/components/report";
import { InvoicedBadge, RentalStatusBadge } from "@/components/status";
import { Alert, Card, Empty, LinkButton, Loading, PageHeader, Table, Td } from "@/components/ui";
import { api } from "@/lib/api";
import { EXPENSE_TYPE, fmtDate, money, rentalCode } from "@/lib/format";
import type { SingleVehicleReport } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function VehicleReportPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Report />
    </Suspense>
  );
}

function Report() {
  const { id } = useParams<{ id: string }>();
  const [range, setRange] = useRange();
  const { data, error } = useApi(() => api.get<SingleVehicleReport>(`/vehicles/${id}/report`, range), [id, range.from, range.to]);
  const cur = data?.currency;

  return (
    <>
      <PageHeader
        title={data ? `Reporte de ${data.vehicle.brand} ${data.vehicle.model} ${data.vehicle.year}` : "Reporte del vehículo"}
        subtitle={data && <span className="font-mono">{data.vehicle.plate}</span>}
        actions={
          <>
            <LinkButton variant="secondary" href={`/reportes${rangeQuery(range)}`}>
              Todos los autos
            </LinkButton>
            <LinkButton variant="secondary" href={`/vehiculos/${id}`}>
              Ver vehículo
            </LinkButton>
          </>
        }
      />
      <RangeFilter range={range} onChange={setRange} excelPath={`/vehicles/${id}/report/excel`} />
      {error ? (
        <Alert>{error}</Alert>
      ) : !data ? (
        <Loading />
      ) : (
        <>
          <SummaryStats summary={data.summary} currency={data.currency} />
          <div className="flex flex-col gap-4">
            <Card title="Alquileres">
              {data.rentals.length === 0 ? (
                <Empty>No hay alquileres entregados en ese período.</Empty>
              ) : (
                <Table head={["Código", "Entregado", "Cliente", "Días", "Por alquiler", "Otros cargos", "Peajes", "Total", "Falta cobrar", "Facturado", "Estado"]}>
                  {data.rentals.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <Td>
                        <Link href={`/alquileres/${r.id}`} className="font-medium hover:underline">
                          {rentalCode(r.id)}
                        </Link>
                      </Td>
                      <Td className="whitespace-nowrap">{fmtDate(r.date)}</Td>
                      <Td>{r.customer}</Td>
                      <Td>{r.days}</Td>
                      <Td className="whitespace-nowrap">{money(r.rentalAmount, cur)}</Td>
                      <Td className="whitespace-nowrap">{money(r.otherCharges, cur)}</Td>
                      <Td className="whitespace-nowrap">{money(r.tolls, cur)}</Td>
                      <Td className="whitespace-nowrap">{money(r.total, cur)}</Td>
                      <Td className="whitespace-nowrap">{money(r.owed, cur)}</Td>
                      <Td>
                        <InvoicedBadge invoiced={r.invoiced} />
                      </Td>
                      <Td>
                        <RentalStatusBadge status={r.status} />
                      </Td>
                    </tr>
                  ))}
                </Table>
              )}
            </Card>
            <Card title="Gastos">
              {data.expenses.length === 0 ? (
                <Empty>No hay gastos en ese período.</Empty>
              ) : (
                <Table head={["Fecha", "Tipo", "Descripción", "Monto"]}>
                  {data.expenses.map((e) => (
                    <tr key={e.id}>
                      <Td className="whitespace-nowrap">{fmtDate(e.date)}</Td>
                      <Td>{EXPENSE_TYPE[e.type]}</Td>
                      <Td>{e.description || "—"}</Td>
                      <Td className="whitespace-nowrap">{money(e.amount, cur)}</Td>
                    </tr>
                  ))}
                </Table>
              )}
            </Card>
          </div>
        </>
      )}
    </>
  );
}
