"use client";

import { useRouter } from "next/navigation";
import { CustomerForm } from "@/components/customer-form";
import { Card, PageHeader } from "@/components/ui";

export default function NewCustomerPage() {
  const router = useRouter();
  return (
    <>
      <PageHeader title="Nuevo cliente" subtitle="Después de crearlo vas a poder subir las fotos de la cédula y la libreta." />
      <Card>
        <CustomerForm onSaved={(c) => router.replace(`/clientes/${c.id}`)} />
      </Card>
    </>
  );
}
