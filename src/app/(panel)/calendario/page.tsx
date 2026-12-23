"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Alert, Button, LinkButton, Loading, PageHeader, Select } from "@/components/ui";
import { api } from "@/lib/api";
import { addDays, CATEGORY, fmtDateTime, localDay, RENTAL_STATUS, RENTAL_STATUS_COLOR, rentalCode } from "@/lib/format";
import type { Rental, Vehicle } from "@/lib/types";
import { useApi } from "@/lib/use-api";

type CalendarData = { from: string; to: string; vehicles: Vehicle[]; rentals: Rental[] };

const WEEKDAYS = ["Do", "Lu", "Ma", "Mi", "Ju", "Vi", "Sá"];
const DAY_WIDTH = 44; // px por día

/** Guía de fechas: una fila por auto, una columna por día y una barra por alquiler. */
export default function CalendarPage() {
  const [span, setSpan] = useState(21);
  const [from, setFrom] = useState(() => addDays(localDay(), -2));
  const to = addDays(from, span - 1);
  const today = localDay();

  const { data, error, loading } = useApi(() => api.get<CalendarData>("/rentals/calendar", { from, to }), [from, to]);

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
        subtitle="Ocupación de cada auto por día. Tocá una barra para ver el alquiler."
        actions={<LinkButton href="/alquileres/nuevo">Nuevo alquiler</LinkButton>}
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button variant="secondary" onClick={() => setFrom(addDays(from, -7))}>
          ← Semana
        </Button>
        <Button variant="secondary" onClick={() => setFrom(addDays(today, -2))}>
          Hoy
        </Button>
        <Button variant="secondary" onClick={() => setFrom(addDays(from, 7))}>
          Semana →
        </Button>
        <input
          type="date"
          value={from}
          onChange={(e) => e.target.value && setFrom(e.target.value)}
          className="rounded-md border border-slate-300 px-2 py-1.5 text-sm"
        />
        <Select
          className="w-auto"
          value={span}
          onChange={(e) => setSpan(Number(e.target.value))}
          options={[
            { value: 14, label: "2 semanas" },
            { value: 21, label: "3 semanas" },
            { value: 31, label: "1 mes" },
            { value: 62, label: "2 meses" },
          ]}
        />
        <div className="ml-auto flex flex-wrap gap-3 text-xs">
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
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <div style={{ minWidth: 200 + span * DAY_WIDTH }}>
            {/* Encabezado de días */}
            <div className="sticky top-0 z-10 flex border-b border-slate-200 bg-slate-50 text-xs">
              <div className="sticky left-0 z-20 w-[200px] shrink-0 border-r border-slate-200 bg-slate-50 px-3 py-2 font-medium text-slate-500">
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
              <div key={v.id} className="flex border-b border-slate-100 last:border-b-0">
                <Link
                  href={`/vehiculos/${v.id}`}
                  className="sticky left-0 z-10 w-[200px] shrink-0 border-r border-slate-200 bg-white px-3 py-2 hover:bg-slate-50"
                >
                  <p className="truncate text-sm font-medium">
                    {v.brand} {v.model}
                  </p>
                  <p className="text-xs text-slate-500">
                    {v.plate} · {CATEGORY[v.category]}
                    {v.status === "MAINTENANCE" && <span className="text-amber-700"> · En taller</span>}
                  </p>
                </Link>
                <div className="relative" style={{ width: span * DAY_WIDTH, height: 48 }}>
                  {/* Grilla */}
                  <div className="absolute inset-0 flex">
                    {days.map((d) => (
                      <div
                        key={d}
                        style={{ width: DAY_WIDTH }}
                        className={`shrink-0 border-r border-slate-100 ${d === today ? "bg-sky-50" : ""} ${v.status === "MAINTENANCE" ? "bg-amber-50/60" : ""}`}
                      />
                    ))}
                  </div>
                  {/* Alquileres */}
                  {(byVehicle.get(v.id) ?? []).map((r) => {
                    const { left, width } = position(r);
                    return (
                      <Link
                        key={r.id}
                        href={`/alquileres/${r.id}`}
                        title={`${rentalCode(r.id)} · ${r.customer.firstName} ${r.customer.lastName}\n${fmtDateTime(r.startAt)} → ${fmtDateTime(r.endAt)}\n${RENTAL_STATUS[r.status]}`}
                        style={{ left, width }}
                        className={`absolute top-2 flex h-8 items-center overflow-hidden rounded border px-2 text-xs font-medium shadow-sm hover:brightness-95 ${RENTAL_STATUS_COLOR[r.status]}`}
                      >
                        <span className="truncate">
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
    </>
  );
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
