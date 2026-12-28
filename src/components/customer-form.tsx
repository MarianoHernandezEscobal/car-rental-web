"use client";

import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { DOCUMENT_TYPE, options } from "@/lib/format";
import type { Customer } from "@/lib/types";
import { Alert, Button, Field, Input, Select, Textarea } from "./ui";

type FormValues = Omit<Customer, "id" | "createdAt">;

const EMPTY: FormValues = {
  firstName: "",
  lastName: "",
  nickname: "",
  documentType: "CI",
  documentNumber: "",
  email: "",
  phone: "",
  address: "",
  city: "",
  country: "Uruguay",
  company: "",
  nationality: "",
  birthDate: "",
  licenseNumber: "",
  licenseIssued: "",
  licenseExpiry: "",
  notes: "",
};

export function CustomerForm({ customer, onSaved }: { customer?: Customer; onSaved: (c: Customer) => void }) {
  const [values, setValues] = useState<FormValues>(() => {
    if (!customer) return EMPTY;
    // Solo los campos del formulario: la ficha trae además alquileres y documentos, y el backend rechaza lo que no conoce.
    return Object.fromEntries((Object.keys(EMPTY) as (keyof FormValues)[]).map((k) => [k, customer[k] ?? ""])) as FormValues;
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const set = (k: keyof FormValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setValues((v) => ({ ...v, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const saved = customer
        ? await api.patch<Customer>(`/customers/${customer.id}`, values)
        : await api.post<Customer>("/customers", values);
      onSaved(saved);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      {error && <Alert>{error}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre *">
          <Input required value={values.firstName} onChange={set("firstName")} />
        </Field>
        <Field label="Apellido *">
          <Input required value={values.lastName} onChange={set("lastName")} />
        </Field>
        <Field label="Sobrenombre" hint="También sirve para buscarlo">
          <Input maxLength={80} value={values.nickname ?? ""} onChange={set("nickname")} />
        </Field>
        <div className="hidden sm:block" />
        <Field label="Tipo de documento">
          <Select value={values.documentType} onChange={set("documentType")} options={options(DOCUMENT_TYPE)} />
        </Field>
        <Field label="Número de documento *" hint="Con o sin puntos y guion">
          <Input required value={values.documentNumber} onChange={set("documentNumber")} />
        </Field>
        <Field label="Teléfono">
          <Input type="tel" value={values.phone ?? ""} onChange={set("phone")} />
        </Field>
        <Field label="Email">
          <Input type="email" value={values.email ?? ""} onChange={set("email")} />
        </Field>
        <Field label="Fecha de nacimiento">
          <Input type="date" value={values.birthDate ?? ""} onChange={set("birthDate")} />
        </Field>
        <Field label="Nacionalidad">
          <Input maxLength={60} value={values.nationality ?? ""} onChange={set("nationality")} />
        </Field>
        <Field label="Dirección">
          <Input value={values.address ?? ""} onChange={set("address")} />
        </Field>
        <Field label="Ciudad">
          <Input value={values.city ?? ""} onChange={set("city")} />
        </Field>
        <Field label="País">
          <Input value={values.country ?? ""} onChange={set("country")} />
        </Field>
        <Field label="Empresa">
          <Input maxLength={120} value={values.company ?? ""} onChange={set("company")} />
        </Field>
        <Field label="N° de libreta de conducir">
          <Input value={values.licenseNumber ?? ""} onChange={set("licenseNumber")} />
        </Field>
        <Field label="Expedición de la libreta">
          <Input type="date" value={values.licenseIssued ?? ""} onChange={set("licenseIssued")} />
        </Field>
        <Field label="Vencimiento de la libreta" hint="Si vence antes de la devolución, no deja reservar">
          <Input type="date" value={values.licenseExpiry ?? ""} onChange={set("licenseExpiry")} />
        </Field>
      </div>
      <Field label="Notas internas">
        <Textarea value={values.notes ?? ""} onChange={set("notes")} />
      </Field>
      <div className="flex justify-end">
        <Button type="submit" loading={saving}>
          {customer ? "Guardar cambios" : "Crear cliente"}
        </Button>
      </div>
    </form>
  );
}
