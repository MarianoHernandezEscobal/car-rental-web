"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { RentalMedia } from "@/components/rental-media";
import { RentalStatusBadge } from "@/components/status";
import { Alert, Button, Card, Empty, Field, Info, Input, LinkButton, Loading, Modal, PageHeader, Select, Table, Td } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import {
  CHARGE_TYPE,
  DOCUMENT_TYPE,
  fmtDate,
  fmtDateTime,
  FUEL_LEVELS,
  money,
  options,
  PAYMENT_METHOD,
  PAYMENT_TYPE,
  rentalCode,
} from "@/lib/format";
import type { ChargeType, PaymentMethod, PaymentType, RentalDetail } from "@/lib/types";
import { useApi } from "@/lib/use-api";

type ModalKind = "deliver" | "return" | "cancel" | "payment" | "charge" | null;

export default function RentalPage() {
  const { id } = useParams<{ id: string }>();
  const { isAdmin } = useAuth();
  const { data: r, setData, error, loading } = useApi(() => api.get<RentalDetail>(`/rentals/${id}`), [id]);
  const [modal, setModal] = useState<ModalKind>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (loading && !r) return <Loading />;
  if (error) return <Alert>{error}</Alert>;
  if (!r) return null;

  const cur = r.currency;

  async function run(fn: () => Promise<RentalDetail>) {
    setBusy(true);
    setActionError(null);
    try {
      setData(await fn());
      setModal(null);
    } catch (e) {
      setActionError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function openContract(action: (path: string) => Promise<void>, copies: number) {
    setBusy(true);
    setActionError(null);
    try {
      await action(`/rentals/${id}/contract?copies=${copies}`);
    } catch (e) {
      setActionError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title={`Alquiler ${rentalCode(r.id)}`}
        subtitle={
          <span className="flex items-center gap-2">
            <RentalStatusBadge status={r.status} /> Creado el {fmtDateTime(r.createdAt)}
            {r.createdBy ? ` por ${r.createdBy.name}` : ""}
          </span>
        }
        actions={
          <>
            {r.status === "RESERVED" && <Button onClick={() => setModal("deliver")}>Entregar auto</Button>}
            {r.status === "ACTIVE" && <Button onClick={() => setModal("return")}>Registrar devolución</Button>}
            {r.status !== "CANCELLED" && (
              <>
                <Button variant="secondary" disabled={busy} onClick={() => openContract(api.printPdf, 2)}>
                  Imprimir contrato
                </Button>
                <Button variant="secondary" disabled={busy} onClick={() => openContract(api.download, 1)}>
                  Descargar contrato
                </Button>
              </>
            )}
            {r.status !== "CANCELLED" && r.status !== "COMPLETED" && (
              <LinkButton variant="secondary" href={`/alquileres/${r.id}/editar`}>
                Editar
              </LinkButton>
            )}
            {r.status === "RESERVED" && (
              <Button variant="danger" onClick={() => setModal("cancel")}>
                Cancelar
              </Button>
            )}
          </>
        }
      />
      {actionError && !modal && (
        <div className="mb-4">
          <Alert>{actionError}</Alert>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <Card title="Cliente y vehículo">
            <dl className="grid gap-4 sm:grid-cols-2">
              <Info label="Cliente">
                <Link href={`/clientes/${r.customer.id}`} className="font-medium hover:underline">
                  {r.customer.firstName} {r.customer.lastName}
                  {r.customer.nickname && <span className="font-normal text-slate-500"> “{r.customer.nickname}”</span>}
                </Link>
                <span className="block text-xs text-slate-500">
                  {r.customer.documentType && DOCUMENT_TYPE[r.customer.documentType]} {r.customer.documentNumber}
                  {r.customer.phone ? ` · ${r.customer.phone}` : ""}
                </span>
                {r.customer.licenseExpiry && <span className="block text-xs text-slate-500">Libreta vence {fmtDate(r.customer.licenseExpiry)}</span>}
              </Info>
              {r.additionalDriver && (
                <Info label="Conductor adicional">
                  <Link href={`/clientes/${r.additionalDriver.id}`} className="font-medium hover:underline">
                    {r.additionalDriver.firstName} {r.additionalDriver.lastName}
                  </Link>
                  <span className="block text-xs text-slate-500">
                    {DOCUMENT_TYPE[r.additionalDriver.documentType]} {r.additionalDriver.documentNumber}
                    {r.additionalDriver.phone ? ` · ${r.additionalDriver.phone}` : ""}
                  </span>
                </Info>
              )}
              <Info label="Vehículo">
                <Link href={`/vehiculos/${r.vehicle.id}`} className="font-medium hover:underline">
                  {r.vehicle.brand} {r.vehicle.model}
                </Link>
                <span className="block font-mono text-xs text-slate-500">{r.vehicle.plate}</span>
              </Info>
              <Info label="Retiro">
                {fmtDateTime(r.startAt)}
                {r.pickupLocation && <span className="block text-xs text-slate-500">{r.pickupLocation}</span>}
              </Info>
              <Info label="Devolución">
                {fmtDateTime(r.endAt)}
                {r.returnLocation && <span className="block text-xs text-slate-500">{r.returnLocation}</span>}
              </Info>
              {(r.deliveredAt || r.returnedAt) && (
                <>
                  <Info label="Entregado">
                    {r.deliveredAt && `${fmtDateTime(r.deliveredAt)} · ${r.mileageOut?.toLocaleString("es-UY")} km${r.fuelOut ? ` · ${r.fuelOut}` : ""}`}
                  </Info>
                  <Info label="Devuelto">
                    {r.returnedAt &&
                      `${fmtDateTime(r.returnedAt)} · ${r.mileageIn?.toLocaleString("es-UY")} km${r.fuelIn ? ` · ${r.fuelIn}` : ""}` +
                        (r.mileageIn != null && r.mileageOut != null ? ` (${(r.mileageIn - r.mileageOut).toLocaleString("es-UY")} km recorridos)` : "")}
                  </Info>
                </>
              )}
              {r.status === "CANCELLED" && (
                <Info label="Cancelado">
                  {fmtDateTime(r.cancelledAt)}
                  {r.cancelReason ? ` · ${r.cancelReason}` : ""}
                </Info>
              )}
              {r.notes && (
                <div className="sm:col-span-2">
                  <Info label="Notas">
                    <span className="whitespace-pre-wrap">{r.notes}</span>
                  </Info>
                </div>
              )}
            </dl>
          </Card>

          <RentalMedia rentalId={r.id} status={r.status} />

          <Card title="Pagos" actions={<Button variant="secondary" onClick={() => setModal("payment")}>Registrar pago</Button>}>
            {r.payments.length === 0 ? (
              <Empty>Todavía no hay pagos registrados.</Empty>
            ) : (
              <Table head={["Fecha", "Tipo", "Medio", "Monto", "Referencia", ""]}>
                {r.payments.map((p) => {
                  const negative = p.type === "REFUND";
                  return (
                    <tr key={p.id}>
                      <Td className="whitespace-nowrap">{fmtDateTime(p.paidAt)}</Td>
                      <Td>{PAYMENT_TYPE[p.type]}</Td>
                      <Td>{PAYMENT_METHOD[p.method]}</Td>
                      <Td className={`whitespace-nowrap ${negative ? "text-red-600" : ""}`}>
                        {negative ? "- " : ""}
                        {money(p.amount, cur)}
                      </Td>
                      <Td className="text-xs text-slate-500">
                        {[p.reference, p.notes, p.createdBy?.name].filter(Boolean).join(" · ") || "—"}
                      </Td>
                      <Td>
                        {isAdmin && (
                          <button
                            className="text-xs text-red-600 hover:underline"
                            onClick={() => confirm("¿Borrar este pago?") && run(() => api.del<RentalDetail>(`/payments/${p.id}`))}
                          >
                            Borrar
                          </button>
                        )}
                      </Td>
                    </tr>
                  );
                })}
              </Table>
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card
            title="Importe"
            actions={r.status !== "CANCELLED" && <Button variant="secondary" onClick={() => setModal("charge")}>Agregar cargo</Button>}
          >
            <Row label={`${r.days} día${r.days === 1 ? "" : "s"}${r.fixedPrice ? " · precio total" : ` × ${money(r.dailyRate, cur)}`}`} value={money(r.baseAmount, cur)} />
            {r.extras.map((e) => (
              <div key={e.id} className="flex items-center gap-2">
                <Row className="flex-1" label={e.description || CHARGE_TYPE[e.type]} value={money(e.amount, cur)} />
                {r.status !== "CANCELLED" && (
                  <button
                    className="text-xs text-red-600 hover:underline disabled:opacity-50"
                    disabled={busy}
                    onClick={() => confirm("¿Quitar este cargo?") && run(() => api.del<RentalDetail>(`/rentals/${r.id}/charges/${e.id}`))}
                  >
                    Quitar
                  </button>
                )}
              </div>
            ))}
            <Row label="Total" value={money(r.total, cur)} strong />
            <Row label="Cobrado" value={money(r.paid, cur)} />
            <Row
              label="Saldo"
              value={money(r.balance, cur)}
              strong
              className={r.balance > 0 ? "text-red-600" : r.balance < 0 ? "text-amber-600" : "text-emerald-700"}
            />
          </Card>
          <Card tone={r.invoiced ? "emerald" : "rose"} title={r.invoiced ? "Facturado" : "Sin facturar"}>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={r.invoiced}
                disabled={busy}
                onChange={(e) => run(() => api.patch<RentalDetail>(`/rentals/${r.id}`, { invoiced: e.target.checked }))}
              />
              Ya se le facturó al cliente
            </label>
          </Card>
        </div>
      </div>

      <DeliverModal open={modal === "deliver"} rental={r} busy={busy} error={actionError} onClose={() => setModal(null)} onSubmit={(b) => run(() => api.post(`/rentals/${r.id}/deliver`, b))} />
      <ReturnModal open={modal === "return"} rental={r} busy={busy} error={actionError} onClose={() => setModal(null)} onSubmit={(b) => run(() => api.post(`/rentals/${r.id}/return`, b))} />
      <CancelModal open={modal === "cancel"} busy={busy} error={actionError} onClose={() => setModal(null)} onSubmit={(b) => run(() => api.post(`/rentals/${r.id}/cancel`, b))} />
      <ChargeModal open={modal === "charge"} busy={busy} error={actionError} onClose={() => setModal(null)} onSubmit={(b) => run(() => api.post(`/rentals/${r.id}/charges`, b))} />
      <PaymentModal open={modal === "payment"} rental={r} busy={busy} error={actionError} onClose={() => setModal(null)} onSubmit={(b) => run(() => api.post(`/rentals/${r.id}/payments`, b))} />
    </>
  );
}

function Row({ label, value, strong, className }: { label: string; value: string; strong?: boolean; className?: string }) {
  return (
    <div className={`flex justify-between gap-2 py-1 text-sm ${strong ? "font-semibold" : ""} ${className ?? ""}`}>
      <span>{label}</span>
      <span className="whitespace-nowrap">{value}</span>
    </div>
  );
}

type ModalProps<T> = { open: boolean; busy: boolean; error: string | null; onClose: () => void; onSubmit: (body: T) => void };

function DeliverModal({ rental, ...p }: ModalProps<object> & { rental: RentalDetail }) {
  const [mileage, setMileage] = useState(String(rental.vehicle.mileage ?? ""));
  const [fuel, setFuel] = useState("Lleno");
  return (
    <Modal title="Entregar auto al cliente" open={p.open} onClose={p.onClose}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          p.onSubmit({ mileageOut: mileage === "" ? undefined : Number(mileage), fuelOut: fuel });
        }}
      >
        {p.error && <Alert>{p.error}</Alert>}
        <Field label="Kilometraje de salida">
          <Input type="number" min={0} value={mileage} onChange={(e) => setMileage(e.target.value)} />
        </Field>
        <Field label="Combustible de salida">
          <Select value={fuel} onChange={(e) => setFuel(e.target.value)} options={FUEL_LEVELS.map((f) => ({ value: f, label: f }))} />
        </Field>
        <Button type="submit" loading={p.busy}>
          Confirmar entrega
        </Button>
      </form>
    </Modal>
  );
}

function ReturnModal({ rental, ...p }: ModalProps<object> & { rental: RentalDetail }) {
  const [mileage, setMileage] = useState("");
  const [fuel, setFuel] = useState("Lleno");
  const late = new Date() > new Date(rental.endAt);
  return (
    <Modal title="Registrar devolución" open={p.open} onClose={p.onClose}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          p.onSubmit({
            mileageIn: Number(mileage),
            fuelIn: fuel,
          });
        }}
      >
        {p.error && <Alert>{p.error}</Alert>}
        {late && <Alert kind="warning">La devolución estaba prevista para el {fmtDateTime(rental.endAt)}. Si corresponde, agregá después un cargo por el día extra.</Alert>}
        <Field label={`Kilometraje de llegada *${rental.mileageOut != null ? ` (salió con ${rental.mileageOut.toLocaleString("es-UY")} km)` : ""}`}>
          <Input type="number" required min={rental.mileageOut ?? 0} value={mileage} onChange={(e) => setMileage(e.target.value)} />
        </Field>
        <Field label="Combustible de llegada">
          <Select value={fuel} onChange={(e) => setFuel(e.target.value)} options={FUEL_LEVELS.map((f) => ({ value: f, label: f }))} />
        </Field>
        <p className="text-xs text-slate-500">Los peajes, combustible, daños o días extra se agregan después, en Importe.</p>
        <Button type="submit" loading={p.busy}>
          Confirmar devolución
        </Button>
      </form>
    </Modal>
  );
}

function CancelModal(p: ModalProps<{ reason: string }>) {
  const [reason, setReason] = useState("");
  return (
    <Modal title="Cancelar reserva" open={p.open} onClose={p.onClose}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          p.onSubmit({ reason });
        }}
      >
        {p.error && <Alert>{p.error}</Alert>}
        <Field label="Motivo (opcional)">
          <Input value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
        <p className="text-xs text-slate-500">Si el cliente había pagado una seña, registrá la devolución en Pagos.</p>
        <Button type="submit" variant="danger" loading={p.busy}>
          Cancelar reserva
        </Button>
      </form>
    </Modal>
  );
}

function ChargeModal(p: ModalProps<object>) {
  // Modal desmonta su contenido al cerrarse: el formulario va aparte para que arranque vacío cada vez.
  return (
    <Modal title="Agregar cargo" open={p.open} onClose={p.onClose}>
      <ChargeForm {...p} />
    </Modal>
  );
}

function ChargeForm(p: ModalProps<object>) {
  const [type, setType] = useState<ChargeType>("TOLL");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        p.onSubmit({ type, amount: Number(amount), description });
      }}
    >
      {p.error && <Alert>{p.error}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Tipo">
          <Select value={type} onChange={(e) => setType(e.target.value as ChargeType)} options={options(CHARGE_TYPE)} />
        </Field>
        <Field label="Monto *">
          <Input type="number" required min={0.01} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
      </div>
      <Field label="Descripción" hint="Combustible, daños, día extra…">
        <Input maxLength={120} value={description} onChange={(e) => setDescription(e.target.value)} />
      </Field>
      <Button type="submit" loading={p.busy}>
        Agregar cargo
      </Button>
    </form>
  );
}

function PaymentModal({ rental, ...p }: ModalProps<object> & { rental: RentalDetail }) {
  const [type, setType] = useState<PaymentType>("PAYMENT");
  const [method, setMethod] = useState<PaymentMethod>("CASH");
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");

  // Sugiere el monto según el tipo.
  const suggested: Record<PaymentType, number> = {
    PAYMENT: Math.max(rental.balance, 0),
    REFUND: Math.max(-rental.balance, 0),
  };

  return (
    <Modal title="Registrar pago" open={p.open} onClose={p.onClose}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          p.onSubmit({ type, method, amount: Number(amount), reference, notes });
        }}
      >
        {p.error && <Alert>{p.error}</Alert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Tipo">
            <Select
              value={type}
              onChange={(e) => {
                const t = e.target.value as PaymentType;
                setType(t);
                setAmount(suggested[t] ? String(suggested[t]) : "");
              }}
              options={options(PAYMENT_TYPE)}
            />
          </Field>
          <Field label="Medio de pago">
            <Select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)} options={options(PAYMENT_METHOD)} />
          </Field>
        </div>
        <Field label="Monto *" hint={suggested[type] ? `Sugerido: ${money(suggested[type], rental.currency)}` : undefined}>
          <Input type="number" required min={0.01} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={suggested[type] ? String(suggested[type]) : ""} />
        </Field>
        <Field label="Referencia" hint="N° de transferencia, últimos dígitos de la tarjeta…">
          <Input value={reference} onChange={(e) => setReference(e.target.value)} />
        </Field>
        <Field label="Nota">
          <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
        <Button type="submit" loading={p.busy}>
          Guardar pago
        </Button>
      </form>
    </Modal>
  );
}
