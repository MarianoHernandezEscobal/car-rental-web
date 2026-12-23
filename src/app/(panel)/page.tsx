"use client";

import Link from "next/link";
import { Alert, Badge, Card, Empty, LinkButton, Loading, PageHeader } from "@/components/ui";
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
        <Stat label="Autos disponibles" value={`${stats.availableNow} de ${stats.vehicles}`} />
        <Stat label="Alquilados ahora" value={stats.rentedNow} />
        <Stat label="Cobrado este mes" value={money(stats.incomeThisMonth, currency)} />
        <Stat label="Falta cobrar" value={money(stats.owed, currency)} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Salidas de hoy">
          <RentalList rentals={data.pickups} when={(r) => r.startAt} empty="No hay entregas pendientes hoy." overdueText="Atrasada" />
        </Card>
        <Card title="Devoluciones de hoy">
          <RentalList rentals={data.returns} when={(r) => r.endAt} empty="No hay devoluciones pendientes hoy." overdueText="Atrasada" />
        </Card>
        <Card title="Próximos 7 días" className="lg:col-span-2">
          <RentalList rentals={data.upcoming} when={(r) => r.startAt} empty="No hay reservas para los próximos días." />
        </Card>
        <InvoicedCard title="Sin facturar" href="/alquileres?invoiced=false" summary={data.notInvoiced} currency={currency} />
        <InvoicedCard title="Facturados" href="/alquileres?invoiced=true" summary={data.invoiced} currency={currency} />
      </div>
    </>
  );
}

function InvoicedCard({ title, href, summary, currency }: { title: string; href: string; summary: InvoicedSummary; currency: string }) {
  return (
    <Card title={`${title} (${summary.count})`} actions={<Link href={href} className="text-sm text-slate-600 hover:underline">Ver todos</Link>}>
      <p className="mb-2 text-sm text-slate-600">
        Total {money(summary.total, currency)} · Cobrado {money(summary.paid, currency)} · Falta {money(summary.balance, currency)}
      </p>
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
                <span className="whitespace-nowrap">{money(r.total, r.currency)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <p className="text-xs uppercase text-slate-500">{label}</p>
      <p className="mt-1 text-xl font-semibold">{value}</p>
    </div>
  );
}

function RentalList({
  rentals,
  when,
  empty,
  overdueText,
}: {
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
                {r.overdue && overdueText && <Badge className="ml-2 border-red-300 bg-red-100 text-red-700">{overdueText}</Badge>}
              </p>
              <p className="text-xs text-slate-500">
                {r.vehicle.brand} {r.vehicle.model} · {r.vehicle.plate} · {rentalCode(r.id)}
                {r.customer.phone ? ` · ${r.customer.phone}` : ""}
              </p>
            </div>
            <span className="whitespace-nowrap text-sm text-slate-600">{fmtDateTime(when(r))}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
