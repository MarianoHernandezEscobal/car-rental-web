"use client";

import { useEffect, useRef, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import type { Vehicle } from "@/lib/types";
import { Alert, Button } from "./ui";

type WithPhoto = Pick<Vehicle, "id" | "brand" | "model" | "photo">;

// Cada foto se baja una sola vez por sesión, aunque aparezca en varias pantallas.
const cache = new Map<string, Promise<string>>();

function loadPhoto(id: number, photo: string) {
  let url = cache.get(photo);
  if (!url) {
    url = api.blobUrl(`/vehicles/${id}/photo?v=${encodeURIComponent(photo)}`);
    url.catch(() => cache.delete(photo));
    cache.set(photo, url);
  }
  return url;
}

/** Foto del auto, o un dibujo si no tiene. El tamaño lo da className. */
export function VehiclePhoto({ vehicle, className = "" }: { vehicle: WithPhoto; className?: string }) {
  const { id, photo } = vehicle;
  const [loaded, setLoaded] = useState<{ photo: string; url: string } | null>(null);

  useEffect(() => {
    if (!photo) return;
    let cancelled = false;
    loadPhoto(id, photo).then((url) => !cancelled && setLoaded({ photo, url })).catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [id, photo]);

  if (photo && loaded?.photo === photo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={loaded.url} alt={`${vehicle.brand} ${vehicle.model}`} className={`shrink-0 rounded object-cover ${className}`} />;
  }
  return (
    <div className={`flex shrink-0 items-center justify-center rounded bg-slate-100 text-slate-400 ${className}`} aria-hidden>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className="h-1/2 max-h-16">
        <path d="M5 11l1.6-4.2A2 2 0 0 1 8.5 5.5h7a2 2 0 0 1 1.9 1.3L19 11M5 11h14a2 2 0 0 1 2 2v4H3v-4a2 2 0 0 1 2-2zM5 17v2M19 17v2M7 14h.01M17 14h.01" />
      </svg>
    </div>
  );
}

const MAX_SIDE = 1200;

/** Achica la foto y la pasa a JPG, así el calendario carga rápido aunque se saque con el celular. */
async function shrink(file: File): Promise<File> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("No se pudo leer la foto: probá con una JPG o PNG");
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d")!;
  // El JPG no tiene transparencia: sin esto, un PNG recortado queda con fondo negro.
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  if (!blob) throw new Error("No se pudo procesar la foto");
  return new File([blob], "foto.jpg", { type: "image/jpeg" });
}

export const uploadVehiclePhoto = async (vehicleId: number, file: File) =>
  api.upload<Vehicle>(`/vehicles/${vehicleId}/photo`, await shrink(file));

/** Foto grande de la ficha, con los botones para cambiarla o quitarla. */
export function VehiclePhotoEditor({ vehicle, onChange }: { vehicle: Vehicle; onChange: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await action();
      onChange();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <VehiclePhoto vehicle={vehicle} className="aspect-[4/3] w-full" />
      {error && <Alert>{error}</Alert>}
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ""; // permite volver a elegir el mismo archivo
          if (file) run(() => uploadVehiclePhoto(vehicle.id, file));
        }}
      />
      <div className="flex gap-2">
        <Button type="button" variant="secondary" loading={busy} onClick={() => input.current?.click()}>
          {vehicle.photo ? "Cambiar foto" : "Agregar foto"}
        </Button>
        {vehicle.photo && (
          <Button type="button" variant="ghost" disabled={busy} onClick={() => confirm("¿Quitar la foto?") && run(() => api.del(`/vehicles/${vehicle.id}/photo`))}>
            Quitar
          </Button>
        )}
      </div>
    </div>
  );
}
