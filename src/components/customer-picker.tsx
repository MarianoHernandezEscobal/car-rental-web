"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { DOCUMENT_TYPE } from "@/lib/format";
import type { Customer, Paginated } from "@/lib/types";
import { useDebounced } from "@/lib/use-debounced";
import { CustomerForm } from "./customer-form";
import { Button, Input, Modal } from "./ui";

type Picked = Pick<Customer, "id" | "firstName" | "lastName" | "nickname" | "documentType" | "documentNumber" | "licenseExpiry">;

/** Buscador de clientes con opción de crear uno nuevo sin salir del formulario. */
export function CustomerPicker({ value, onChange, disabled }: { value: Picked | null; onChange: (c: Picked | null) => void; disabled?: boolean }) {
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<Customer[]>([]);
  const [creating, setCreating] = useState(false);
  const q = useDebounced(search);

  useEffect(() => {
    if (!q.trim()) return setResults([]);
    let cancelled = false;
    api.get<Paginated<Customer>>("/customers", { search: q, limit: 8 }).then((r) => !cancelled && setResults(r.items)).catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [q]);

  if (value) {
    return (
      <div className="flex items-center justify-between rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-sm">
        <span>
          <strong>
            {value.firstName} {value.lastName}
          </strong>
          {value.nickname && <span className="font-normal text-slate-500"> “{value.nickname}”</span>}{" "}
          · {DOCUMENT_TYPE[value.documentType]} {value.documentNumber}
        </span>
        {!disabled && (
          <button type="button" className="text-slate-600 hover:underline" onClick={() => onChange(null)}>
            Cambiar
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="flex gap-2">
        <Input placeholder="Buscar cliente por nombre, sobrenombre o documento…" value={search} onChange={(e) => setSearch(e.target.value)} disabled={disabled} />
        <Button type="button" variant="secondary" onClick={() => setCreating(true)} disabled={disabled}>
          Nuevo
        </Button>
      </div>
      {results.length > 0 && (
        <ul className="absolute z-20 mt-1 w-full overflow-hidden rounded-md border border-slate-200 bg-white shadow-lg">
          {results.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                className="w-full px-3 py-2 text-left text-sm hover:bg-slate-50"
                onClick={() => {
                  onChange(c);
                  setSearch("");
                }}
              >
                <strong>
                  {c.lastName}, {c.firstName}
                </strong>
                {c.nickname && <span className="font-normal text-slate-500"> “{c.nickname}”</span>}{" "}
                · {DOCUMENT_TYPE[c.documentType]} {c.documentNumber}
              </button>
            </li>
          ))}
        </ul>
      )}
      <Modal title="Nuevo cliente" open={creating} onClose={() => setCreating(false)}>
        <CustomerForm
          onSaved={(c) => {
            onChange(c);
            setCreating(false);
          }}
        />
      </Modal>
    </div>
  );
}
