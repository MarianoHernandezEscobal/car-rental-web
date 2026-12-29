"use client";

import Link from "next/link";
import { Alert, Badge, Card, Empty, LinkButton, Loading, PageHeader, type Tone } from "@/components/ui";
import { api } from "@/lib/api";
import { fmtDate, fmtDateTime, money, rentalCode } from "@/lib/format";
import type { Rental, RentalWithBalance } from "@/lib/types";
import { useApi } from "@/lib/use-api";

type InvoicedSummary = { count: number; total: number; paid: number; balance: number; latest: RentalWithBalance[] };

type Dashboard = {
  today: string;
  currency: string;
  pickups: (Rental & { overdue: boolean })[];
  returns: (Rental & { overdue: boolean })[];
  upcoming: Rental[];
  invoiced: InvoicedSummary;
  notInvoiced: InvoicedSummary;
  stats: {
    vehicles: number;
    rentedNow: number;
    maintenance: number;
    availableNow: number;
    incomeThisMonth: number;
    owed: number;
  };
};

export default function DashboardPage() {
  const { data, error, loading } = useApi(() => api.get<Dashboard>("/dashboard"), []);

  if (loading && !data) return <Loading />;
  if (error) return <Alert>{error}</Alert>;
  if (!data) return null;
  const { stats, currency } = data;

  return (
    <>
      <PageHeader
        title="Inicio"
        subtitle={`Hoy, ${fmtDate(data.today)}`}
        actions={<LinkButton href="/alquileres/nuevo">Nuevo alquiler</LinkButton>}
      />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat tone="emerald" label="Autos disponibles" value={`${stats.availableNow} de ${stats.vehicles}`} />
        <Stat tone="sky" label="Alquilados ahora" value={stats.rentedNow} />
        <Stat tone="violet" label="Cobrado este mes" value={money(stats.incomeThisMonth, currency)} />
        <Stat tone="rose" label="Falta cobrar" value={money(stats.owed, currency)} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card tone="orange" title={`↗ Salidas de hoy (${data.pickups.length})`}>
          <RentalList tone="orange" rentals={data.pickups} when={(r) => r.startAt} empty="No hay entregas pendientes hoy." overdueText="Atrasada" />
        </Card>
        <Card tone="sky" title={`↙ Entradas de hoy: devoluciones (${data.returns.length})`}>
          <RentalList tone="sky" rentals={data.returns} when={(r) => r.endAt} empty="No hay devoluciones pendientes hoy." overdueText="Atrasada" />
        </Card>
        <Card tone="violet" title={`Salidas de los próximos 7 días (${data.upcoming.length})`} className="lg:col-span-2">
          <RentalList tone="violet" rentals={data.upcoming} when={(r) => r.startAt} empty="No hay reservas para los próximos días." />
        </Card>
        <InvoicedCard tone="rose" title="Sin facturar" href="/alquileres?invoiced=false" summary={data.notInvoiced} currency={currency} />
        <InvoicedCard tone="emerald" title="Facturados" href="/alquileres?invoiced=true" summary={data.invoiced} currency={currency} />
      </div>
    </>
  );
}

const PILL: Record<Tone, string> = {
  orange: "bg-orange-100 text-orange-800",
  sky: "bg-sky-100 text-sky-800",
  violet: "bg-violet-100 text-violet-800",
  rose: "bg-rose-100 text-rose-800",
  emerald: "bg-emerald-100 text-emerald-800",
};

function InvoicedCard({ tone, title, href, summary, currency }: { tone: Tone; title: string; href: string; summary: InvoicedSummary; currency: string }) {
  return (
    <Card tone={tone} title={`${title} (${summary.count})`} actions={<Link href={href} className="text-sm text-slate-600 hover:underline">Ver todos</Link>}>
      <div className="mb-3 grid grid-cols-3 gap-2 text-center">
        <Amount label="Total" value={money(summary.total, currency)} className="bg-slate-100 text-slate-800" />
        <Amount label="Cobrado" value={money(summary.paid, currency)} className="bg-emerald-50 text-emerald-800" />
        <Amount label="Falta" value={money(summary.balance, currency)} className={summary.balance > 0 ? "bg-rose-50 text-rose-800" : "bg-slate-100 text-slate-800"} />
      </div>
      {summary.latest.length === 0 ? (
        <Empty>No hay alquileres.</Empty>
      ) : (
        <ul className="divide-y divide-slate-100">
          {summary.latest.map((r) => (
            <li key={r.id}>
              <Link href={`/alquileres/${r.id}`} className="flex justify-between gap-3 py-2 text-sm hover:bg-slate-50">
                <span>
                  {rentalCode(r.id)} · {r.customer.firstName} {r.customer.lastName}
                </span>
                <span className={`self-center whitespace-nowrap rounded px-2 py-0.5 font-medium ${PILL[tone]}`}>{money(r.total, r.currency)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function Amount({ label, value, className }: { label: string; value: string; className: string }) {
  return (
    <div className={`rounded-md px-2 py-1.5 ${className}`}>
      <p className="text-xs">{label}</p>
      <p className="text-xs font-semibold sm:text-sm">{value}</p>
    </div>
  );
}

const STAT: Record<Tone, string> = {
  orange: "border-l-orange-500",
  sky: "border-l-sky-500",
  violet: "border-l-violet-500",
  rose: "border-l-rose-500",
  emerald: "border-l-emerald-500",
};

function Stat({ tone, label, value }: { tone: Tone; label: string; value: React.ReactNode }) {
  return (
    <div className={`rounded-lg border border-l-4 border-slate-200 bg-white p-3 sm:p-4 ${STAT[tone]}`}>
      <p className="text-xs uppercase text-slate-500">{label}</p>
      <p className="mt-1 text-lg sm:text-xl font-semibold">{value}</p>
    </div>
  );
}

function RentalList({
  tone,
  rentals,
  when,
  empty,
  overdueText,
}: {
  tone: Tone;
  rentals: (Rental & { overdue?: boolean })[];
  when: (r: Rental) => string;
  empty: string;
  overdueText?: string;
}) {
  if (!rentals.length) return <Empty>{empty}</Empty>;
  return (
    <ul className="divide-y divide-slate-100">
      {rentals.map((r) => (
        <li key={r.id}>
          <Link href={`/alquileres/${r.id}`} className="flex items-center justify-between gap-3 py-2 hover:bg-slate-50">
            <div>
              <p className="text-sm font-medium">
                {r.customer.firstName} {r.customer.lastName}
                {r.overdue && overdueText && <Badge className="ml-2 border-red-600 bg-red-600 text-white">{overdueText}</Badge>}
              </p>
              <p className="text-xs text-slate-500">
                {r.vehicle.brand} {r.vehicle.model} · {r.vehicle.plate} · {rentalCode(r.id)}
                {r.customer.phone ? ` · ${r.customer.phone}` : ""}
              </p>
            </div>
            <span className={`whitespace-nowrap rounded px-2 py-1 text-sm font-medium ${PILL[tone]}`}>{fmtDateTime(when(r))}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
