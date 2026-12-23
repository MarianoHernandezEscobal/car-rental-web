"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { RentalForm } from "@/components/rental-form";
import { Loading, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import type { Customer } from "@/lib/types";
import { useApi } from "@/lib/use-api";

function NewRental() {
  const router = useRouter();
  const params = useSearchParams();
  const customerId = params.get("customerId");
  const vehicleId = params.get("vehicleId");
  // Si viene desde la ficha de un cliente, lo deja elegido.
  const { data: customer, loading } = useApi(
    () => (customerId ? api.get<Customer>(`/customers/${customerId}`) : Promise.resolve(null)),
    [customerId],
  );
  if (loading) return <Loading />;
  return (
    <RentalForm
      initialCustomer={customer}
      initialVehicleId={vehicleId ? Number(vehicleId) : undefined}
      onSaved={(r) => router.replace(`/alquileres/${r.id}`)}
    />
  );
}

export default function NewRentalPage() {
  return (
    <>
      <PageHeader title="Nuevo alquiler" />
      <Suspense fallback={<Loading />}>
        <NewRental />
      </Suspense>
    </>
  );
}
