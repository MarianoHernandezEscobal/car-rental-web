"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { RentalStatusBadge, VehicleStatusBadge } from "@/components/status";
import { Alert, Button, Card, Empty, Info, LinkButton, Loading, PageHeader, Table, Td } from "@/components/ui";
import { VehicleExpenses } from "@/components/vehicle-expenses";
import { VehiclePhotoEditor } from "@/components/vehicle-photo";
import { VehicleForm } from "@/components/vehicle-form";
import { api, errorMessage } from "@/lib/api";
import { CATEGORY, FUEL, fmtDateTime, money, rentalCode, TRANSMISSION } from "@/lib/format";
import { useAuth } from "@/lib/auth";
import type { Paginated, Rental, Vehicle } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function VehiclePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { isAdmin } = useAuth();
  const { data: v, error, loading, reload } = useApi(() => api.get<Vehicle>(`/vehicles/${id}`), [id]);
  const rentals = useApi(() => api.get<Paginated<Rental>>("/rentals", { vehicleId: id, limit: 50 }), [id]);
  const [editing, setEditing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  if (loading && !v) return <Loading />;
  if (error) return <Alert>{error}</Alert>;
  if (!v) return null;

  async function remove() {
    if (!v || !confirm(`¿Borrar el vehículo ${v.plate}?`)) return;
    try {
      await api.del(`/vehicles/${v.id}`);
      router.replace("/vehiculos");
    } catch (e) {
      setActionError(errorMessage(e));
    }
  }

  return (
    <>
      <PageHeader
        title={`${v.brand} ${v.model} ${v.year}`}
        subtitle={
          <span className="flex items-center gap-2">
            <span className="font-mono">{v.plate}</span> <VehicleStatusBadge status={v.status} />
          </span>
        }
        actions={
          <>
            <LinkButton variant="secondary" href={`/reportes/${v.id}`}>
              Ver reporte
            </LinkButton>
            <Button variant="secondary" onClick={() => setEditing((e) => !e)}>
              {editing ? "Cancelar edición" : "Editar"}
            </Button>
            {isAdmin && rentals.data?.total === 0 && (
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
            <VehicleForm
              vehicle={v}
              onSaved={() => {
                setEditing(false);
                reload();
              }}
            />
          ) : (
            <div className="grid gap-6 md:grid-cols-[260px_1fr]">
              <VehiclePhotoEditor vehicle={v} onChange={reload} />
              <dl className="grid grid-cols-2 content-start gap-4 sm:grid-cols-3">
                <Info label="Categoría">{CATEGORY[v.category]}</Info>
                <Info label="Transmisión">{TRANSMISSION[v.transmission]}</Info>
                <Info label="Combustible">{FUEL[v.fuel]}</Info>
                <Info label="Plazas">{v.seats}</Info>
                <Info label="Color">{v.color}</Info>
                <Info label="Kilometraje">{v.mileage.toLocaleString("es-UY")} km</Info>
                <Info label="Precio por día">{money(v.dailyRate)}</Info>
                {v.notes && (
                  <div className="col-span-2 sm:col-span-3">
                    <Info label="Notas">
                      <span className="whitespace-pre-wrap">{v.notes}</span>
                    </Info>
                  </div>
                )}
              </dl>
            </div>
          )}
        </Card>

        <Card title="Alquileres" actions={v.status === "AVAILABLE" && <LinkButton href={`/alquileres/nuevo?vehicleId=${v.id}`}>Alquilar</LinkButton>}>
          {!rentals.data ? (
            <Loading />
          ) : rentals.data.items.length === 0 ? (
            <Empty>Este vehículo no tiene alquileres.</Empty>
          ) : (
            <Table head={["Código", "Cliente", "Retiro", "Devolución", "Total", "Estado"]}>
              {rentals.data.items.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <Td>
                    <Link href={`/alquileres/${r.id}`} className="font-medium hover:underline">
                      {rentalCode(r.id)}
                    </Link>
                  </Td>
                  <Td>
                    {r.customer.firstName} {r.customer.lastName}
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

        <VehicleExpenses vehicleId={v.id} />
      </div>
    </>
  );
}
