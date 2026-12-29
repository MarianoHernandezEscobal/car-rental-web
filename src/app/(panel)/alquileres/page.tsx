"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { InvoicedBadge, RentalStatusBadge } from "@/components/status";
import { Alert, Empty, Input, LinkButton, Loading, PageHeader, Pagination, Select, Table, Td } from "@/components/ui";
import { api } from "@/lib/api";
import { fmtDateTime, money, options, RENTAL_STATUS, rentalCode } from "@/lib/format";
import type { Paginated, RentalWithBalance } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { useDebounced } from "@/lib/use-debounced";

export default function RentalsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <RentalsList />
    </Suspense>
  );
}

function RentalsList() {
  const params = useSearchParams();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [invoiced, setInvoiced] = useState(params.get("invoiced") ?? "");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const q = useDebounced(search);
  const { data, error, loading } = useApi(
    () => api.get<Paginated<RentalWithBalance>>("/rentals", { search: q, status, invoiced, from, to, page }),
    [q, status, invoiced, from, to, page],
  );
  const reset = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    setPage(1);
  };

  return (
    <>
      <PageHeader title="Alquileres" actions={<LinkButton href="/alquileres/nuevo">Nuevo alquiler</LinkButton>} />
      <div className="mb-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-end">
        <Input
          placeholder="Cliente, documento, matrícula o código…"
          value={search}
          onChange={(e) => reset(setSearch)(e.target.value)}
          className="col-span-2 sm:max-w-xs"
        />
        <Select className="sm:w-auto" value={status} onChange={(e) => reset(setStatus)(e.target.value)} options={options(RENTAL_STATUS)} placeholder="Todos los estados" />
        <Select
          className="sm:w-auto"
          value={invoiced}
          onChange={(e) => reset(setInvoiced)(e.target.value)}
          options={[
            { value: "false", label: "Sin facturar" },
            { value: "true", label: "Facturados" },
          ]}
          placeholder="Facturados y sin facturar"
        />
        <label className="flex min-w-0 flex-col gap-1 text-sm text-slate-600 sm:flex-row sm:items-center">
          Desde <Input type="date" className="sm:w-auto" value={from} onChange={(e) => reset(setFrom)(e.target.value)} />
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-sm text-slate-600 sm:flex-row sm:items-center">
          Hasta <Input type="date" className="sm:w-auto" value={to} onChange={(e) => reset(setTo)(e.target.value)} />
        </label>
      </div>
      {error && <Alert>{error}</Alert>}
      {loading && !data ? (
        <Loading />
      ) : data && data.items.length === 0 ? (
        <Empty>No hay alquileres con esos filtros.</Empty>
      ) : (
        data && (
          <>
            <Table head={["Código", "Cliente", "Vehículo", "Retiro", "Devolución", "Total", "Saldo", "Facturado", "Estado"]}>
              {data.items.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <Td>
                    <Link href={`/alquileres/${r.id}`} className="font-medium hover:underline">
                      {rentalCode(r.id)}
                    </Link>
                  </Td>
                  <Td>
                    {r.customer.firstName} {r.customer.lastName}
                    {r.customer.nickname && <span className="font-normal text-slate-500"> “{r.customer.nickname}”</span>}
                  </Td>
                  <Td>
                    {r.vehicle.brand} {r.vehicle.model} <span className="text-slate-500">· {r.vehicle.plate}</span>
                  </Td>
                  <Td className="whitespace-nowrap">{fmtDateTime(r.startAt)}</Td>
                  <Td className="whitespace-nowrap">{fmtDateTime(r.endAt)}</Td>
                  <Td className="whitespace-nowrap">{money(r.total, r.currency)}</Td>
                  <Td className="whitespace-nowrap">{r.status === "CANCELLED" ? "—" : money(r.balance, r.currency)}</Td>
                  <Td>
                    <InvoicedBadge invoiced={r.invoiced} />
                  </Td>
                  <Td>
                    <RentalStatusBadge status={r.status} />
                  </Td>
                </tr>
              ))}
            </Table>
            <Pagination page={data.page} limit={data.limit} total={data.total} onChange={setPage} />
          </>
        )
      )}
    </>
  );
}
