"use client";

import { useEffect, useRef, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { fmtDate, fmtDateTime } from "@/lib/format";
import type { RentalMediaItem, RentalMediaList, RentalMediaStage, RentalStatus } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { Alert, Button, Card, Spinner } from "./ui";

const MAX_BYTES = 1024 * 1024 * 1024;
// Sin HEIC a propósito: así el iPhone convierte las fotos a JPG, que se ven en cualquier navegador.
const ACCEPT = "video/*,image/jpeg,image/png,image/webp";

// Algunos celulares no informan el tipo del archivo: se deduce por la extensión.
const MIME_BY_EXT: Record<string, string> = {
  mp4: "video/mp4",
  m4v: "video/mp4",
  mov: "video/quicktime",
  webm: "video/webm",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  heic: "image/heic",
};
const mimeOf = (file: File) => MIME_BY_EXT[file.name.split(".").pop()?.toLowerCase() ?? ""] ?? file.type.split(";")[0];

const STAGES: { stage: RentalMediaStage; title: string; uploadable: RentalStatus[] }[] = [
  { stage: "DELIVERY", title: "Antes (entrega)", uploadable: ["RESERVED", "ACTIVE"] },
  { stage: "RETURN", title: "Después (devolución)", uploadable: ["ACTIVE", "COMPLETED"] },
];

/** Videos y fotos del auto, antes y después lado a lado, para detectar daños nuevos. */
export function RentalMedia({ rentalId, status }: { rentalId: number; status: RentalStatus }) {
  const { isAdmin } = useAuth();
  // status: al entregar o devolver cambia la fecha de borrado.
  const { data, setData, error, loading } = useApi(() => api.get<RentalMediaList>(`/rentals/${rentalId}/media`), [rentalId, status]);
  const [actionError, setActionError] = useState<string | null>(null);

  async function run(fn: () => Promise<RentalMediaList>) {
    setActionError(null);
    try {
      setData(await fn());
    } catch (e) {
      setActionError(errorMessage(e));
    }
  }

  const toggleKeep = (keep: boolean) => {
    if (!keep && !confirm("Los videos y fotos van a volver a borrarse solos. Si ya pasó el plazo, se borran esta noche. ¿Continuar?")) return;
    run(() => api.patch(`/rentals/${rentalId}/media`, { keep }));
  };

  return (
    <Card title="Estado del auto">
      {error && <Alert>{error}</Alert>}
      {loading && !data && <Spinner />}
      {data && (
        <div className="flex flex-col gap-4">
          {actionError && <Alert>{actionError}</Alert>}
          <div className="grid gap-4 sm:grid-cols-2">
            {STAGES.map((s) => (
              <Stage
                key={s.stage}
                rentalId={rentalId}
                stage={s.stage}
                title={s.title}
                canUpload={s.uploadable.includes(status)}
                items={data.items.filter((i) => i.stage === s.stage)}
                onChange={setData}
                onError={setActionError}
                onRemove={isAdmin ? (id) => confirm("¿Borrar este archivo? No se puede recuperar.") && run(() => api.del(`/rental-media/${id}`)) : undefined}
              />
            ))}
          </div>
          <div className="border-t border-slate-100 pt-3">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={data.keep} disabled={data.keep && !isAdmin} onChange={(e) => toggleKeep(e.target.checked)} />
              Hay un daño o un reclamo: conservar los videos y fotos
            </label>
            <p className="mt-1 text-xs text-slate-500">
              {data.keep
                ? "No se borran solos."
                : data.expiresAt
                  ? `Se borran solos a partir del ${fmtDate(data.expiresAt)}.`
                  : `Se borran solos ${data.retentionDays} días después de la devolución.`}
            </p>
          </div>
        </div>
      )}
    </Card>
  );
}

function Stage({
  rentalId,
  stage,
  title,
  canUpload,
  items,
  onChange,
  onError,
  onRemove,
}: {
  rentalId: number;
  stage: RentalMediaStage;
  title: string;
  canUpload: boolean;
  items: RentalMediaItem[];
  onChange: (list: RentalMediaList) => void;
  onError: (e: string | null) => void;
  onRemove?: (id: number) => void;
}) {
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<{ text: string; fraction: number } | null>(null);
  const uploading = progress !== null;

  // Cerrar la página corta la subida: el navegador pide confirmación.
  useEffect(() => {
    if (!uploading) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [uploading]);

  async function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!files.length) return;
    onError(null);
    const failures: string[] = [];
    for (const [i, file] of files.entries()) {
      const text = files.length > 1 ? `Subiendo ${i + 1} de ${files.length}` : "Subiendo";
      setProgress({ text, fraction: 0 });
      try {
        if (file.size > MAX_BYTES) throw new Error("supera 1 GB, grabá un video más corto o en 1080p");
        const mimeType = mimeOf(file);
        const { id, uploadUrl } = await api.post<{ id: number; uploadUrl: string }>(`/rentals/${rentalId}/media`, {
          stage,
          filename: file.name.slice(-255),
          mimeType,
          size: file.size,
        });
        await api.putFile(uploadUrl, file, mimeType, (fraction) => setProgress({ text, fraction }));
        onChange(await api.post<RentalMediaList>(`/rental-media/${id}/complete`));
      } catch (err) {
        failures.push(`${file.name}: ${errorMessage(err)}`);
      }
    }
    setProgress(null);
    if (failures.length) onError(failures.join(" · "));
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-slate-200 p-3">
      <h3 className="text-sm font-medium">{title}</h3>
      {items.length === 0 && !uploading && <p className="text-sm text-slate-500">Sin videos ni fotos.</p>}
      {items.map((m) => (
        <MediaItem key={m.id} item={m} onRemove={onRemove && (() => onRemove(m.id))} />
      ))}
      {progress && (
        <div className="text-xs text-slate-600">
          {progress.text}: {Math.round(progress.fraction * 100)}%. No cierres esta página.
          <div className="mt-1 h-2 overflow-hidden rounded bg-slate-100">
            <div className="h-full bg-slate-900 transition-all" style={{ width: `${progress.fraction * 100}%` }} />
          </div>
        </div>
      )}
      {canUpload && (
        <div className="flex flex-wrap gap-2">
          <Button type="button" disabled={uploading} onClick={() => camera.current?.click()}>
            Grabar video
          </Button>
          <Button type="button" variant="secondary" disabled={uploading} onClick={() => gallery.current?.click()}>
            Subir fotos o videos
          </Button>
          {/* capture abre la cámara directo en el celular; en la computadora abre el selector de archivos. */}
          <input ref={camera} type="file" accept="video/*" capture="environment" className="hidden" onChange={onFiles} />
          <input ref={gallery} type="file" accept={ACCEPT} multiple className="hidden" onChange={onFiles} />
        </div>
      )}
    </div>
  );
}

function MediaItem({ item, onRemove }: { item: RentalMediaItem; onRemove?: () => void }) {
  // Hay formatos que no todos los navegadores muestran (HEVC y HEIC de iPhone): queda la descarga.
  const [unsupported, setUnsupported] = useState(false);
  return (
    <figure className="flex flex-col gap-1">
      {unsupported ? (
        <div className="flex h-32 items-center justify-center rounded bg-slate-100 p-3 text-center text-sm text-slate-600">
          No se pudo mostrar acá. Actualizá la página o descargalo.
        </div>
      ) : item.mimeType.startsWith("video/") ? (
        <video src={item.url} controls playsInline preload="metadata" className="max-h-80 w-full rounded bg-black" onError={() => setUnsupported(true)} />
      ) : (
        <a href={item.url} target="_blank" rel="noreferrer">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.url} alt={item.originalName} loading="lazy" className="max-h-80 w-full rounded bg-slate-100 object-contain" onError={() => setUnsupported(true)} />
        </a>
      )}
      <figcaption className="flex items-center justify-between gap-2 text-xs text-slate-500">
        <span>
          {fmtDateTime(item.uploadedAt)}
          {item.uploadedBy ? ` · ${item.uploadedBy.name}` : ""}
        </span>
        <span className="flex gap-2">
          <a href={item.downloadUrl} className="hover:underline">
            Descargar
          </a>
          {onRemove && (
            <button type="button" className="text-red-600 hover:underline" onClick={onRemove}>
              Borrar
            </button>
          )}
        </span>
      </figcaption>
    </figure>
  );
}
