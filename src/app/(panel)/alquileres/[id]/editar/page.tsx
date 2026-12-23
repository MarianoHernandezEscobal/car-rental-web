"use client";

import { useParams, useRouter } from "next/navigation";
import { RentalForm } from "@/components/rental-form";
import { Alert, Loading, PageHeader } from "@/components/ui";
import { api } from "@/lib/api";
import { rentalCode } from "@/lib/format";
import type { RentalDetail } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function EditRentalPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data, error, loading } = useApi(() => api.get<RentalDetail>(`/rentals/${id}`), [id]);

  if (loading) return <Loading />;
  if (error) return <Alert>{error}</Alert>;
  if (!data) return null;
  return (
    <>
      <PageHeader title={`Editar alquiler ${rentalCode(data.id)}`} />
      <RentalForm rental={data} onSaved={(r) => router.replace(`/alquileres/${r.id}`)} />
    </>
  );
}
