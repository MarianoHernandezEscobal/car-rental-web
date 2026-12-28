"use client";

import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { CATEGORY, FUEL, options, TRANSMISSION, VEHICLE_STATUS } from "@/lib/format";
import type { Vehicle } from "@/lib/types";
import { uploadVehiclePhoto } from "./vehicle-photo";
import { Alert, Button, Field, Input, Select, Textarea } from "./ui";

type FormValues = {
  brand: string;
  model: string;
  year: string;
  plate: string;
  color: string;
  category: Vehicle["category"];
  transmission: Vehicle["transmission"];
  fuel: Vehicle["fuel"];
  seats: string;
  mileage: string;
  dailyRate: string;
  status: Vehicle["status"];
  notes: string;
};

export function VehicleForm({ vehicle, onSaved }: { vehicle?: Vehicle; onSaved: (v: Vehicle) => void }) {
  const [v, setV] = useState<FormValues>({
    brand: vehicle?.brand ?? "",
    model: vehicle?.model ?? "",
    year: String(vehicle?.year ?? new Date().getFullYear()),
    plate: vehicle?.plate ?? "",
    color: vehicle?.color ?? "",
    category: vehicle?.category ?? "ECONOMY",
    transmission: vehicle?.transmission ?? "MANUAL",
    fuel: vehicle?.fuel ?? "GASOLINE",
    seats: String(vehicle?.seats ?? 5),
    mileage: String(vehicle?.mileage ?? 0),
    dailyRate: vehicle ? String(vehicle.dailyRate) : "",
    status: vehicle?.status ?? "AVAILABLE",
    notes: vehicle?.notes ?? "",
  });
  const [photo, setPhoto] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = (k: keyof FormValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setV((prev) => ({ ...prev, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const body = { ...v, year: Number(v.year), seats: Number(v.seats), mileage: Number(v.mileage), dailyRate: Number(v.dailyRate) };
    try {
      const saved = vehicle ? await api.patch<Vehicle>(`/vehicles/${vehicle.id}`, body) : await api.post<Vehicle>("/vehicles", body);
      // El auto ya quedó guardado: si falla la foto se avisa y se sigue, para no crearlo dos veces.
      if (photo) await uploadVehiclePhoto(saved.id, photo).catch((err) => alert(`El vehículo se guardó, pero la foto no: ${errorMessage(err)}. Podés agregarla desde su ficha.`));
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
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Marca *">
          <Input required value={v.brand} onChange={set("brand")} />
        </Field>
        <Field label="Modelo *">
          <Input required value={v.model} onChange={set("model")} />
        </Field>
        <Field label="Año *">
          <Input required type="number" min={1950} max={2100} value={v.year} onChange={set("year")} />
        </Field>
        <Field label="Matrícula *">
          <Input required value={v.plate} onChange={set("plate")} className="uppercase" />
        </Field>
        <Field label="Color">
          <Input value={v.color} onChange={set("color")} />
        </Field>
        <Field label="Categoría">
          <Select value={v.category} onChange={set("category")} options={options(CATEGORY)} />
        </Field>
        <Field label="Transmisión">
          <Select value={v.transmission} onChange={set("transmission")} options={options(TRANSMISSION)} />
        </Field>
        <Field label="Combustible">
          <Select value={v.fuel} onChange={set("fuel")} options={options(FUEL)} />
        </Field>
        <Field label="Plazas">
          <Input type="number" min={1} max={50} value={v.seats} onChange={set("seats")} />
        </Field>
        <Field label="Kilometraje">
          <Input type="number" min={0} value={v.mileage} onChange={set("mileage")} />
        </Field>
        <Field label="Precio por día *" hint="Se propone al cargar un alquiler; ahí se puede cambiar">
          <Input required type="number" min={0} step="0.01" value={v.dailyRate} onChange={set("dailyRate")} />
        </Field>
        <Field label="Estado" hint="En mantenimiento o inactivo no se puede reservar">
          <Select value={v.status} onChange={set("status")} options={options(VEHICLE_STATUS)} />
        </Field>
      </div>
      <Field label="Notas (seguro, service, detalles…)">
        <Textarea value={v.notes} onChange={set("notes")} />
      </Field>
      {!vehicle && (
        <Field label="Foto">
          <Input type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
        </Field>
      )}
      <div className="flex justify-end">
        <Button type="submit" loading={saving}>
          {vehicle ? "Guardar cambios" : "Crear vehículo"}
        </Button>
      </div>
    </form>
  );
}
