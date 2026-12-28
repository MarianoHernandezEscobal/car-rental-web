"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { CustomerDocuments } from "@/components/customer-documents";
import { CustomerForm } from "@/components/customer-form";
import { RentalStatusBadge } from "@/components/status";
import { Alert, Button, Card, Empty, Info, LinkButton, Loading, PageHeader, Table, Td } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { DOCUMENT_TYPE, localDay, fmtDate, fmtDateTime, money, rentalCode } from "@/lib/format";
import type { CustomerDetail } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function CustomerPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: c, error, loading, reload } = useApi(() => api.get<CustomerDetail>(`/customers/${id}`), [id]);
  const [editing, setEditing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  if (loading && !c) return <Loading />;
  if (error) return <Alert>{error}</Alert>;
  if (!c) return null;

  const today = localDay();
  const licenseExpired = c.licenseExpiry && c.licenseExpiry < today;

  async function remove() {
    if (!c || !confirm(`¿Borrar a ${c.firstName} ${c.lastName}? También se borran sus documentos.`)) return;
    try {
      await api.del(`/customers/${c.id}`);
      router.replace("/clientes");
    } catch (e) {
      setActionError(errorMessage(e));
    }
  }

  return (
    <>
      <PageHeader
        title={`${c.firstName} ${c.lastName}`}
        subtitle={`${c.nickname ? `“${c.nickname}” · ` : ""}${DOCUMENT_TYPE[c.documentType]} ${c.documentNumber}`}
        actions={
          <>
            <LinkButton href={`/alquileres/nuevo?customerId=${c.id}`}>Nuevo alquiler</LinkButton>
            <Button variant="secondary" onClick={() => setEditing((e) => !e)}>
              {editing ? "Cancelar edición" : "Editar datos"}
            </Button>
            {c.rentals.length === 0 && (
              <Button variant="danger" onClick={remove}>
                Borrar
              </Button>
            )}
          </>
        }
      />
      {actionError && (
        <div className="mb-4">
          <Alert>{actionError}</Alert>
        </div>
      )}

      <div className="flex flex-col gap-4">
        <Card title="Datos">
          {editing ? (
            <CustomerForm
              customer={c}
              onSaved={() => {
                setEditing(false);
                reload();
              }}
            />
          ) : (
            <dl className="grid gap-4 sm:grid-cols-3">
              <Info label="Teléfono">{c.phone}</Info>
              <Info label="Email">{c.email}</Info>
              <Info label="Nacimiento">{c.birthDate && fmtDate(c.birthDate)}</Info>
              <Info label="Dirección">{[c.address, c.city, c.country].filter(Boolean).join(", ")}</Info>
              <Info label="Nacionalidad">{c.nationality}</Info>
              <Info label="Empresa">{c.company}</Info>
              <Info label="Libreta">{c.licenseNumber}</Info>
              <Info label="Libreta expedida">{c.licenseIssued && fmtDate(c.licenseIssued)}</Info>
              <Info label="Libreta vence">
                {c.licenseExpiry && <span className={licenseExpired ? "font-medium text-red-600" : ""}>{fmtDate(c.licenseExpiry)}{licenseExpired ? " (vencida)" : ""}</span>}
              </Info>
              {c.notes && (
                <div className="sm:col-span-3">
                  <Info label="Notas">
                    <span className="whitespace-pre-wrap">{c.notes}</span>
                  </Info>
                </div>
              )}
            </dl>
          )}
        </Card>

        <Card title="Documentos">
          <CustomerDocuments customerId={c.id} initial={c.documents} />
        </Card>

        <Card title={`Alquileres (${c.rentals.length})`}>
          {c.rentals.length === 0 ? (
            <Empty>Sin alquileres todavía.</Empty>
          ) : (
            <Table head={["Código", "Vehículo", "Retiro", "Devolución", "Total", "Estado"]}>
              {c.rentals.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <Td>
                    <Link href={`/alquileres/${r.id}`} className="font-medium hover:underline">
                      {rentalCode(r.id)}
                    </Link>
                  </Td>
                  <Td>
                    {r.vehicle.brand} {r.vehicle.model} · {r.vehicle.plate}
                  </Td>
                  <Td>{fmtDateTime(r.startAt)}</Td>
                  <Td>{fmtDateTime(r.endAt)}</Td>
                  <Td>{money(r.total, r.currency)}</Td>
                  <Td>
                    <RentalStatusBadge status={r.status} />
                  </Td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      </div>
    </>
  );
}
