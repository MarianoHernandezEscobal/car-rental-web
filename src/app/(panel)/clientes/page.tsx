"use client";

import Link from "next/link";
import { useState } from "react";
import { Alert, Empty, Input, LinkButton, Loading, PageHeader, Pagination, Table, Td } from "@/components/ui";
import { api } from "@/lib/api";
import { DOCUMENT_TYPE, localDay, fmtDate } from "@/lib/format";
import type { Customer, Paginated } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { useDebounced } from "@/lib/use-debounced";

export default function CustomersPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const q = useDebounced(search);
  const { data, error, loading } = useApi(() => api.get<Paginated<Customer>>("/customers", { search: q, page }), [q, page]);
  const today = localDay();

  return (
    <>
      <PageHeader title="Clientes" actions={<LinkButton href="/clientes/nuevo">Nuevo cliente</LinkButton>} />
      <Input
        placeholder="Buscar por nombre, sobrenombre, documento, teléfono o email…"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setPage(1);
        }}
        className="mb-4 max-w-md"
      />
      {error && <Alert>{error}</Alert>}
      {loading && !data ? (
        <Loading />
      ) : data && data.items.length === 0 ? (
        <Empty>{q ? "No hay clientes que coincidan con la búsqueda." : "Todavía no hay clientes."}</Empty>
      ) : (
        data && (
          <>
            <Table head={["Nombre", "Documento", "Teléfono", "Email", "Libreta vence"]}>
              {data.items.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50">
                  <Td>
                    <Link href={`/clientes/${c.id}`} className="font-medium hover:underline">
                      {c.lastName}, {c.firstName}
                    </Link>
                    {c.nickname && <span className="font-normal text-slate-500"> “{c.nickname}”</span>}
                  </Td>
                  <Td>
                    {DOCUMENT_TYPE[c.documentType]} {c.documentNumber}
                  </Td>
                  <Td>{c.phone ?? "—"}</Td>
                  <Td>{c.email ?? "—"}</Td>
                  <Td className={c.licenseExpiry && c.licenseExpiry < today ? "font-medium text-red-600" : ""}>{fmtDate(c.licenseExpiry)}</Td>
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
