import { RENTAL_STATUS, RENTAL_STATUS_COLOR, VEHICLE_STATUS } from "@/lib/format";
import type { RentalStatus, VehicleStatus } from "@/lib/types";
import { Badge } from "./ui";

export function RentalStatusBadge({ status }: { status: RentalStatus }) {
  return <Badge className={RENTAL_STATUS_COLOR[status]}>{RENTAL_STATUS[status]}</Badge>;
}

export function InvoicedBadge({ invoiced }: { invoiced: boolean }) {
  return invoiced ? (
    <Badge className="whitespace-nowrap border-emerald-300 bg-emerald-100 text-emerald-800">Facturado</Badge>
  ) : (
    <Badge className="whitespace-nowrap border-rose-300 bg-rose-100 text-rose-800">Sin facturar</Badge>
  );
}

export function VehicleStatusBadge({ status, rentedNow }: { status: VehicleStatus; rentedNow?: boolean }) {
  if (rentedNow) return <Badge className="border-sky-300 bg-sky-100 text-sky-800">Alquilado</Badge>;
  const color: Record<VehicleStatus, string> = {
    AVAILABLE: "border-emerald-300 bg-emerald-100 text-emerald-800",
    MAINTENANCE: "border-amber-300 bg-amber-100 text-amber-800",
    INACTIVE: "border-slate-300 bg-slate-100 text-slate-500",
  };
  return <Badge className={color[status]}>{VEHICLE_STATUS[status]}</Badge>;
}
