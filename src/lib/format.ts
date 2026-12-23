import type {
  ChargeType,
  DocumentType,
  ExpenseType,
  FuelType,
  PaymentMethod,
  PaymentType,
  RentalStatus,
  Role,
  Transmission,
  VehicleCategory,
  VehicleStatus,
} from "./types";

export const TZ = "America/Montevideo";

export function money(n: number | null | undefined, currency = "USD") {
  return new Intl.NumberFormat("es-UY", { style: "currency", currency, minimumFractionDigits: 2 }).format(n ?? 0);
}

export function fmtDate(value: string | Date | null | undefined) {
  if (!value) return "—";
  // "YYYY-MM-DD" (columna DATE) se muestra tal cual, sin pasar por zonas horarias.
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value.split("-").reverse().join("/");
  return new Intl.DateTimeFormat("es-UY", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(value));
}

export function fmtDateTime(value: string | Date | null | undefined) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("es-UY", {
    timeZone: TZ,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

/** Día local YYYY-MM-DD. */
export function localDay(value: string | Date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(value));
}

export function addDays(day: string, n: number) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** ISO -> valor para <input type="datetime-local"> (hora local del navegador). */
export function toInputDateTime(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const rentalCode = (id: number) => `A-${String(id).padStart(5, "0")}`;

export const RENTAL_STATUS: Record<RentalStatus, string> = {
  RESERVED: "Reservado",
  ACTIVE: "En curso",
  COMPLETED: "Finalizado",
  CANCELLED: "Cancelado",
};

export const RENTAL_STATUS_COLOR: Record<RentalStatus, string> = {
  RESERVED: "bg-amber-100 text-amber-800 border-amber-300",
  ACTIVE: "bg-sky-100 text-sky-800 border-sky-300",
  COMPLETED: "bg-emerald-100 text-emerald-800 border-emerald-300",
  CANCELLED: "bg-slate-100 text-slate-500 border-slate-300",
};

export const VEHICLE_STATUS: Record<VehicleStatus, string> = {
  AVAILABLE: "Disponible",
  MAINTENANCE: "Mantenimiento",
  INACTIVE: "Inactivo",
};

export const CATEGORY: Record<VehicleCategory, string> = {
  ECONOMY: "Económico",
  COMPACT: "Compacto",
  SEDAN: "Sedán",
  SUV: "SUV",
  PICKUP: "Camioneta",
  VAN: "Van / Utilitario",
};

export const TRANSMISSION: Record<Transmission, string> = { MANUAL: "Manual", AUTOMATIC: "Automática" };

export const FUEL: Record<FuelType, string> = {
  GASOLINE: "Nafta",
  DIESEL: "Diésel",
  HYBRID: "Híbrido",
  ELECTRIC: "Eléctrico",
};

export const DOCUMENT_TYPE: Record<DocumentType, string> = { CI: "CI", PASSPORT: "Pasaporte", DNI: "DNI", OTHER: "Otro" };

export const PAYMENT_TYPE: Record<PaymentType, string> = {
  PAYMENT: "Pago",
  REFUND: "Devolución",
};

export const CHARGE_TYPE: Record<ChargeType, string> = { TOLL: "Peaje", OTHER: "Otro cargo" };

export const EXPENSE_TYPE: Record<ExpenseType, string> = { REPAIR: "Arreglo", MAINTENANCE: "Mantenimiento", OTHER: "Otro gasto" };

export const PAYMENT_METHOD: Record<PaymentMethod, string> = {
  CASH: "Efectivo",
  CARD: "Tarjeta",
  TRANSFER: "Transferencia",
  OTHER: "Otro",
};

export const DOCUMENT_KIND: Record<import("./types").CustomerDocumentKind, string> = {
  ID_FRONT: "Cédula (frente)",
  ID_BACK: "Cédula (dorso)",
  LICENSE_FRONT: "Libreta de conducir (frente)",
  LICENSE_BACK: "Libreta de conducir (dorso)",
  OTHER: "Otro documento",
};

export const ROLE: Record<Role, string> = { ADMIN: "Administrador", EMPLOYEE: "Empleado" };

export const FUEL_LEVELS = ["Vacío", "1/4", "1/2", "3/4", "Lleno"];

export const options = <T extends string>(labels: Record<T, string>) =>
  (Object.entries(labels) as [T, string][]).map(([value, label]) => ({ value, label }));
