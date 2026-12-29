"use client";

import Link from "next/link";
import { useState } from "react";
import { VehicleStatusBadge } from "@/components/status";
import { Alert, Empty, Input, LinkButton, Loading, PageHeader, Pagination, Select, Table, Td } from "@/components/ui";
import { VehiclePhoto } from "@/components/vehicle-photo";
import { api } from "@/lib/api";
import { CATEGORY, money, options, TRANSMISSION, VEHICLE_STATUS } from "@/lib/format";
import type { Paginated, Vehicle } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { useDebounced } from "@/lib/use-debounced";

export default function VehiclesPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const q = useDebounced(search);
  const { data, error, loading } = useApi(
    () => api.get<Paginated<Vehicle>>("/vehicles", { search: q, status, category, page }),
    [q, status, category, page],
  );

  return (
    <>
      <PageHeader title="Vehículos" actions={<LinkButton href="/vehiculos/nuevo">Nuevo vehículo</LinkButton>} />
      <div className="mb-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <Input
          placeholder="Buscar por matrícula, marca o modelo…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className="col-span-2 sm:max-w-xs"
        />
        <Select className="sm:w-auto" value={status} onChange={(e) => (setStatus(e.target.value), setPage(1))} options={options(VEHICLE_STATUS)} placeholder="Todos los estados" />
        <Select className="sm:w-auto" value={category} onChange={(e) => (setCategory(e.target.value), setPage(1))} options={options(CATEGORY)} placeholder="Todas las categorías" />
      </div>
      {error && <Alert>{error}</Alert>}
      {loading && !data ? (
        <Loading />
      ) : data && data.items.length === 0 ? (
        <Empty>No hay vehículos{q || status || category ? " con esos filtros" : " cargados todavía"}.</Empty>
      ) : (
        data && (
          <>
            <Table head={["Vehículo", "Matrícula", "Categoría", "Km", "Precio/día", "Estado"]}>
              {data.items.map((v) => (
                <tr key={v.id} className="hover:bg-slate-50">
                  <Td>
                    <div className="flex items-center gap-3">
                      <VehiclePhoto vehicle={v} className="h-12 w-16" />
                      <div>
                        <Link href={`/vehiculos/${v.id}`} className="font-medium hover:underline">
                          {v.brand} {v.model} {v.year}
                        </Link>
                        <p className="text-xs text-slate-500">
                          {TRANSMISSION[v.transmission]} · {v.seats} plazas{v.color ? ` · ${v.color}` : ""}
                        </p>
                      </div>
                    </div>
                  </Td>
                  <Td className="font-mono">{v.plate}</Td>
                  <Td>{CATEGORY[v.category]}</Td>
                  <Td>{v.mileage.toLocaleString("es-UY")}</Td>
                  <Td>{money(v.dailyRate)}</Td>
                  <Td>
                    <VehicleStatusBadge status={v.status} rentedNow={v.rentedNow} />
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
