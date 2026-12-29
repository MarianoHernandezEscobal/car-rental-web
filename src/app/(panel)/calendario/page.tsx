"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { RentalForm } from "@/components/rental-form";
import { Alert, Button, Input, Loading, Modal, PageHeader, Select } from "@/components/ui";
import { VehiclePhoto } from "@/components/vehicle-photo";
import { api } from "@/lib/api";
import { addDays, CATEGORY, fmtDateTime, localDay, RENTAL_STATUS, RENTAL_STATUS_COLOR, rentalCode, toInputDateTime } from "@/lib/format";
import type { Rental, Vehicle } from "@/lib/types";
import { useApi } from "@/lib/use-api";

type CalendarData = { from: string; to: string; vehicles: Vehicle[]; rentals: Rental[] };

const WEEKDAYS = ["Do", "Lu", "Ma", "Mi", "Ju", "Vi", "Sá"];
const DAY_WIDTH = 44; // px por día
const DAY_MS = 86_400_000;

type NewRental = { vehicle?: Vehicle; start?: string; end?: string };

/** Guía de fechas: una fila por auto, una columna por día y una barra por alquiler. */
export default function CalendarPage() {
  const [span, setSpan] = useState(21);
  const [from, setFrom] = useState(() => addDays(localDay(), -2));
  const to = addDays(from, span - 1);
  const today = localDay();

  const [creating, setCreating] = useState<NewRental | null>(null);

  const { data, error, loading, reload } = useApi(() => api.get<CalendarData>("/rentals/calendar", { from, to }), [from, to]);

  const days = useMemo(() => Array.from({ length: span }, (_, i) => addDays(from, i)), [from, span]);
  const byVehicle = useMemo(() => {
    const map = new Map<number, Rental[]>();
    for (const r of data?.rentals ?? []) map.set(r.vehicleId, [...(map.get(r.vehicleId) ?? []), r]);
    return map;
  }, [data]);

  // Posición de una barra: fracción de día según la hora local de retiro y devolución.
  const position = (r: Rental) => {
    const start = Math.max(dayOffset(from, r.startAt), 0);
    const end = Math.min(dayOffset(from, r.endAt), span);
    return { left: start * DAY_WIDTH, width: Math.max((end - start) * DAY_WIDTH, 6) };
  };

  return (
    <>
      <PageHeader
        title="Calendario"
        subtitle="Ocupación de cada auto por día. Tocá un día libre para reservar o una barra para ver el alquiler."
        actions={<Button onClick={() => setCreating({})}>Nuevo alquiler</Button>}
      />

      <div className="mb-4 grid grid-cols-6 items-center gap-2 md:flex md:flex-wrap">
        <Button variant="secondary" className="col-span-2" onClick={() => setFrom(addDays(from, -7))}>
          ← Semana
        </Button>
        <Button variant="secondary" className="col-span-2" onClick={() => setFrom(addDays(today, -2))}>
          Hoy
        </Button>
        <Button variant="secondary" className="col-span-2" onClick={() => setFrom(addDays(from, 7))}>
          Semana →
        </Button>
        <Input
          type="date"
          aria-label="Ver desde"
          value={from}
          onChange={(e) => e.target.value && setFrom(e.target.value)}
          className="col-span-3 md:w-auto"
        />
        <Select
          className="col-span-3 md:w-auto"
          aria-label="Cuánto mostrar"
          value={span}
          onChange={(e) => setSpan(Number(e.target.value))}
          options={[
            { value: 14, label: "2 semanas" },
            { value: 21, label: "3 semanas" },
            { value: 31, label: "1 mes" },
            { value: 62, label: "2 meses" },
          ]}
        />
        <div className="col-span-6 flex flex-wrap gap-3 text-xs md:ml-auto">
          {(["RESERVED", "ACTIVE", "COMPLETED"] as const).map((s) => (
            <span key={s} className="flex items-center gap-1">
              <span className={`inline-block h-3 w-3 rounded border ${RENTAL_STATUS_COLOR[s]}`} /> {RENTAL_STATUS[s]}
            </span>
          ))}
        </div>
      </div>

      {error && <Alert>{error}</Alert>}
      {loading && !data ? (
        <Loading />
      ) : (
        // En el celular el nombre del auto va arriba de su fila, así los días usan todo el ancho.
        // La altura limitada ahí deja los días siempre a la vista al bajar.
        <div className="overflow-auto overscroll-x-contain rounded-lg border border-slate-200 bg-white max-md:max-h-[80dvh]">
          <div className="w-max min-w-full">
            {/* Encabezado de días */}
            <div className="sticky top-0 z-20 flex border-b border-slate-200 bg-slate-50 text-xs">
              <div className="sticky left-0 z-20 hidden w-[230px] shrink-0 border-r border-slate-200 bg-slate-50 px-3 py-2 font-medium text-slate-500 md:block">
                Vehículo
              </div>
              {days.map((d) => {
                const date = new Date(`${d}T12:00:00Z`);
                const weekend = [0, 6].includes(date.getUTCDay());
                return (
                  <div
                    key={d}
                    style={{ width: DAY_WIDTH }}
                    className={`shrink-0 border-r border-slate-100 py-1 text-center ${d === today ? "bg-sky-100 font-semibold text-sky-800" : weekend ? "bg-slate-100" : ""}`}
                  >
                    <div className="text-slate-500">{WEEKDAYS[date.getUTCDay()]}</div>
                    <div>{d.slice(8)}</div>
                    {d.endsWith("-01") || d === from ? <div className="text-[10px] text-slate-400">{monthName(d)}</div> : null}
                  </div>
                );
              })}
            </div>

            {(data?.vehicles ?? []).map((v) => (
              <div key={v.id} className="border-b border-slate-200 last:border-b-0 md:flex md:border-slate-100">
                <Link
                  href={`/vehiculos/${v.id}`}
                  className="sticky left-0 z-10 flex w-fit max-w-[80vw] shrink-0 items-center gap-3 bg-white px-3 pt-2 hover:bg-slate-50 md:w-[230px] md:border-r md:border-slate-200 md:pt-0"
                >
                  <VehiclePhoto vehicle={v} className="h-9 w-12 md:h-12 md:w-16" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {v.brand} {v.model}
                    </p>
                    <p className="text-xs text-slate-500">
                      {v.plate} · {CATEGORY[v.category]}
                      {v.status === "MAINTENANCE" && <span className="text-amber-700"> · En taller</span>}
                    </p>
                  </div>
                </Link>
                <div className="relative h-14 md:h-16" style={{ width: span * DAY_WIDTH }}>
                  {/* Grilla */}
                  <div className="absolute inset-0 flex">
                    {days.map((d) => (
                      <button
                        key={d}
                        type="button"
                        // Fuera del recorrido con Tab (serían cientos): con teclado se usa "Nuevo alquiler".
                        tabIndex={-1}
                        disabled={v.status !== "AVAILABLE"}
                        aria-label={`Reservar ${v.brand} ${v.model} el ${d.slice(8)}/${d.slice(5, 7)}`}
                        onClick={() => setCreating({ vehicle: v, ...proposeDates(d, byVehicle.get(v.id) ?? []) })}
                        style={{ width: DAY_WIDTH }}
                        className={`group shrink-0 border-r border-slate-100 enabled:cursor-pointer enabled:hover:bg-emerald-50 ${d === today ? "bg-sky-50" : ""} ${v.status === "MAINTENANCE" ? "bg-amber-50/60" : ""}`}
                      >
                        <span className="hidden text-lg text-emerald-600 group-enabled:group-hover:inline">+</span>
                      </button>
                    ))}
                  </div>
                  {/* Alquileres */}
                  {(byVehicle.get(v.id) ?? []).map((r) => {
                    const { left, width } = position(r);
                    return (
                      <Link
                        key={r.id}
                        href={`/alquileres/${r.id}`}
                        title={`${rentalCode(r.id)} · ${r.customer.firstName} ${r.customer.lastName}${r.customer.nickname ? ` “${r.customer.nickname}”` : ""}\n${fmtDateTime(r.startAt)} → ${fmtDateTime(r.endAt)}\n${RENTAL_STATUS[r.status]}`}
                        style={{ left, width }}
                        className={`absolute top-2.5 flex h-9 items-center overflow-clip rounded md:top-4 md:h-8 border px-2 text-xs font-medium shadow-sm hover:brightness-95 ${RENTAL_STATUS_COLOR[r.status]}`}
                      >
                        {/* sticky: si el alquiler empezó antes, el nombre sigue a la vista al deslizar. */}
                        <span className="sticky left-2 truncate md:left-[238px]">
                          {r.customer.firstName} {r.customer.lastName}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
            {data && data.vehicles.length === 0 && <p className="p-6 text-center text-sm text-slate-500">Todavía no hay vehículos cargados.</p>}
          </div>
        </div>
      )}

      <Modal
        title={creating?.vehicle ? `Nuevo alquiler · ${creating.vehicle.brand} ${creating.vehicle.model} (${creating.vehicle.plate})` : "Nuevo alquiler"}
        open={!!creating}
        onClose={() => setCreating(null)}
        wide
      >
        <RentalForm
          initialVehicleId={creating?.vehicle?.id}
          initialStart={creating?.start}
          initialEnd={creating?.end}
          onSaved={() => {
            setCreating(null);
            reload();
          }}
        />
      </Modal>
    </>
  );
}

/**
 * Fechas propuestas al tocar un día: de 10:00 a 10:00 del día siguiente.
 * Si ese día vuelve el auto más tarde, arranca cuando vuelve; si sale antes, termina cuando sale.
 */
function proposeDates(day: string, rentals: Rental[]) {
  const busy = rentals
    .filter((r) => r.status === "RESERVED" || r.status === "ACTIVE")
    .map((r) => ({ start: Date.parse(r.startAt), end: Date.parse(r.endAt) }))
    .sort((a, b) => a.start - b.start);
  let start = new Date(`${day}T10:00`).getTime();
  const dayEnd = new Date(`${day}T23:59`).getTime();
  for (const b of busy) if (b.start <= start && b.end > start && b.end <= dayEnd) start = b.end;
  const next = busy.find((b) => b.start > start);
  const end = Math.min(start + DAY_MS, next?.start ?? Infinity);
  return { start: toInputDateTime(new Date(start).toISOString()), end: toInputDateTime(new Date(end).toISOString()) };
}

/** Días (con decimales) entre el inicio del día `from` y un instante, en hora de Uruguay. */
function dayOffset(from: string, iso: string) {
  const day = localDay(iso);
  const whole = (Date.parse(`${day}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000;
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: "America/Montevideo", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso));
  const [h, m] = time.split(":").map(Number);
  return whole + (h * 60 + m) / 1440;
}

function monthName(day: string) {
  return new Intl.DateTimeFormat("es-UY", { month: "short", timeZone: "UTC" }).format(new Date(`${day}T12:00:00Z`));
}
