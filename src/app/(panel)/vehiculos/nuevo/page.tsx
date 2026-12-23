"use client";

import { useRouter } from "next/navigation";
import { Card, PageHeader } from "@/components/ui";
import { VehicleForm } from "@/components/vehicle-form";

export default function NewVehiclePage() {
  const router = useRouter();
  return (
    <>
      <PageHeader title="Nuevo vehículo" />
      <Card>
        <VehicleForm onSaved={(v) => router.replace(`/vehiculos/${v.id}`)} />
      </Card>
    </>
  );
}
