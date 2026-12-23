"use client";

import { useEffect, useRef, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { DOCUMENT_KIND, fmtDateTime } from "@/lib/format";
import type { CustomerDocument, CustomerDocumentKind } from "@/lib/types";
import { Alert, Button, Spinner } from "./ui";

const SLOTS: CustomerDocumentKind[] = ["ID_FRONT", "ID_BACK", "LICENSE_FRONT", "LICENSE_BACK"];
const ACCEPT = "image/jpeg,image/png,image/webp,image/heic,application/pdf";

/** Fotos de cédula y libreta (frente y dorso) más otros documentos del cliente. */
export function CustomerDocuments({ customerId, initial }: { customerId: number; initial: CustomerDocument[] }) {
  const [docs, setDocs] = useState(initial);
  const [error, setError] = useState<string | null>(null);

  const uploaded = (doc: CustomerDocument) =>
    setDocs((list) => [...(doc.kind === "OTHER" ? list : list.filter((d) => d.kind !== doc.kind)), doc]);
  const removed = (id: number) => setDocs((list) => list.filter((d) => d.id !== id));
  const others = docs.filter((d) => d.kind === "OTHER");

  return (
    <div className="flex flex-col gap-4">
      {error && <Alert>{error}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">
        {SLOTS.map((kind) => (
          <DocumentSlot
            key={kind}
            kind={kind}
            customerId={customerId}
            doc={docs.find((d) => d.kind === kind)}
            onUploaded={uploaded}
            onRemoved={removed}
            onError={setError}
          />
        ))}
      </div>
      <div>
        <h3 className="mb-2 text-sm font-medium text-slate-700">Otros documentos</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          {others.map((d) => (
            <DocumentSlot key={d.id} kind="OTHER" customerId={customerId} doc={d} onUploaded={uploaded} onRemoved={removed} onError={setError} />
          ))}
          <DocumentSlot kind="OTHER" customerId={customerId} onUploaded={uploaded} onRemoved={removed} onError={setError} />
        </div>
      </div>
    </div>
  );
}

function DocumentSlot({
  kind,
  customerId,
  doc,
  onUploaded,
  onRemoved,
  onError,
}: {
  kind: CustomerDocumentKind;
  customerId: number;
  doc?: CustomerDocument;
  onUploaded: (d: CustomerDocument) => void;
  onRemoved: (id: number) => void;
  onError: (e: string | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const isPdf = doc?.mimeType === "application/pdf";
  // HEIC (iPhone) no se ve en la mayoría de los navegadores: se ofrece abrirlo.
  const isPreviewable = doc && !isPdf && doc.mimeType !== "image/heic";

  // El archivo es privado: se baja con el token y se muestra como blob.
  useEffect(() => {
    if (!doc) return setUrl(null);
    let objectUrl: string | null = null;
    let cancelled = false;
    api
      .blobUrl(`/customer-documents/${doc.id}/file`)
      .then((u) => {
        objectUrl = u;
        if (!cancelled) setUrl(u);
        else URL.revokeObjectURL(u);
      })
      .catch(() => !cancelled && setUrl(null));
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [doc]);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) return onError("El archivo supera los 10 MB");
    setBusy(true);
    onError(null);
    try {
      onUploaded(await api.upload<CustomerDocument>(`/customers/${customerId}/documents?kind=${kind}`, file));
    } catch (err) {
      onError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!doc || !confirm(`¿Borrar "${DOCUMENT_KIND[doc.kind]}"?`)) return;
    setBusy(true);
    try {
      await api.del(`/customer-documents/${doc.id}`);
      onRemoved(doc.id);
    } catch (err) {
      onError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-slate-200 p-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">{doc ? DOCUMENT_KIND[doc.kind] : kind === "OTHER" ? "Agregar otro documento" : DOCUMENT_KIND[kind]}</span>
        {busy && <Spinner small />}
      </div>

      {doc ? (
        <a href={url ?? undefined} target="_blank" rel="noreferrer" className="block">
          {isPreviewable && url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt={DOCUMENT_KIND[doc.kind]} className="h-40 w-full rounded bg-slate-100 object-contain" />
          ) : (
            <div className="flex h-40 items-center justify-center rounded bg-slate-100 text-sm text-slate-600">
              {url ? `Abrir ${isPdf ? "PDF" : "archivo"}: ${doc.originalName}` : <Spinner />}
            </div>
          )}
        </a>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="flex h-40 items-center justify-center rounded border-2 border-dashed border-slate-300 text-sm text-slate-500 hover:border-slate-400 hover:text-slate-700"
        >
          Subir foto o PDF
        </button>
      )}

      {doc && (
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            {fmtDateTime(doc.createdAt)}
            {doc.uploadedBy ? ` · ${doc.uploadedBy.name}` : ""}
          </span>
          <span className="flex gap-1">
            {kind !== "OTHER" && (
              <Button type="button" variant="ghost" className="px-2 py-1 text-xs" onClick={() => input.current?.click()}>
                Reemplazar
              </Button>
            )}
            <Button type="button" variant="ghost" className="px-2 py-1 text-xs text-red-600" onClick={remove}>
              Borrar
            </Button>
          </span>
        </div>
      )}
      {/* En el celular el selector ofrece sacar la foto con la cámara o elegirla de la galería. */}
      <input ref={input} type="file" accept={ACCEPT} className="hidden" onChange={onFile} />
    </div>
  );
}
