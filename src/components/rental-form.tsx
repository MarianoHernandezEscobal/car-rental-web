"use client";

import { useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { CATEGORY, money, options, PAYMENT_METHOD, toInputDateTime } from "@/lib/format";
import type { Customer, PaymentMethod, Quote, RentalDetail, Vehicle } from "@/lib/types";
import { useDebounced } from "@/lib/use-debounced";
import { CustomerPicker } from "./customer-picker";
import { Alert, Button, Card, Field, Input, Select, Textarea } from "./ui";

type Props = {
  rental?: RentalDetail;
  initialCustomer?: Customer | null;
  initialVehicleId?: number;
  /** Fechas propuestas, en el formato de datetime-local. */
  initialStart?: string;
  initialEnd?: string;
  onSaved: (r: RentalDetail) => void;
};

/** Alta y edición de alquileres. Con el auto ya entregado solo deja cambiar notas, lugares y si está facturado. */
export function RentalForm({ rental, initialCustomer, initialVehicleId, initialStart, initialEnd, onSaved }: Props) {
  const locked = !!rental && rental.status !== "RESERVED";

  const [customer, setCustomer] = useState<Parameters<typeof CustomerPicker>[0]["value"]>(
    rental ? (rental.customer as Customer) : initialCustomer ?? null,
  );
  const [driver, setDriver] = useState<Parameters<typeof CustomerPicker>[0]["value"]>(rental?.additionalDriver ?? null);
  const [startAt, setStartAt] = useState(rental ? toInputDateTime(rental.startAt) : initialStart ?? "");
  const [endAt, setEndAt] = useState(rental ? toInputDateTime(rental.endAt) : initialEnd ?? "");
  const [vehicleId, setVehicleId] = useState<number | "">(rental?.vehicleId ?? initialVehicleId ?? "");
  const [dailyRate, setDailyRate] = useState(rental ? String(rental.dailyRate) : "");
  const [fixedPrice, setFixedPrice] = useState(rental?.fixedPrice ?? false);
  const [agreedTotal, setAgreedTotal] = useState(rental ? String(rental.baseAmount) : "");
  const [invoiced, setInvoiced] = useState(rental?.invoiced ?? false);
  const [initialPayment, setInitialPayment] = useState("");
  const [initialPaymentMethod, setInitialPaymentMethod] = useState<PaymentMethod>("CASH");
  const [pickupLocation, setPickupLocation] = useState(rental?.pickupLocation ?? "");
  const [returnLocation, setReturnLocation] = useState(rental?.returnLocation ?? "");
  const [notes, setNotes] = useState(rental?.notes ?? "");

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const startIso = startAt ? new Date(startAt).toISOString() : "";
  const endIso = endAt ? new Date(endAt).toISOString() : "";
  const datesOk = !!startIso && !!endIso && endIso > startIso;

  // Autos libres en esas fechas (en edición, sin contar este mismo alquiler).
  useEffect(() => {
    if (locked || !datesOk) return setVehicles([]);
    api
      .get<Vehicle[]>("/vehicles/available", { startAt: startIso, endAt: endIso, excludeRentalId: rental?.id })
      .then((free) => {
        setVehicles(free);
        // Auto ya elegido al abrir el formulario: propone su precio.
        const chosen = !rental && free.find((v) => v.id === vehicleId);
        if (chosen) setDailyRate((rate) => rate || String(chosen.dailyRate));
      })
      .catch(() => setVehicles([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startIso, endIso, datesOk, locked, rental?.id]);

  const selectedVehicle = vehicles.find((v) => v.id === vehicleId);
  const vehicleUnavailable = !locked && datesOk && vehicleId !== "" && vehicles.length > 0 && !selectedVehicle;

  // Se manda uno solo: el total acordado o el precio por día.
  const price = fixedPrice
    ? { baseAmount: agreedTotal === "" ? undefined : Number(agreedTotal) }
    : { dailyRate: dailyRate === "" ? undefined : Number(dailyRate) };
  const missingTotal = fixedPrice && agreedTotal === "";

  // Precio en vivo (no guarda nada).
  const quoteInput = useDebounced(
    JSON.stringify({ vehicleId, startAt: startIso, endAt: endIso, fixedPrice, dailyRate, agreedTotal }),
    400,
  );
  useEffect(() => {
    if (locked || !datesOk || vehicleId === "" || missingTotal) {
      setQuoteError(null);
      return setQuote(null);
    }
    let cancelled = false;
    api
      .post<Quote>("/rentals/quote", {
        vehicleId,
        startAt: startIso,
        endAt: endIso,
        ...price,
      })
      .then((q) => {
        if (cancelled) return;
        setQuote(q);
        setQuoteError(null);
      })
      .catch((e) => !cancelled && (setQuote(null), setQuoteError(errorMessage(e))));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quoteInput, locked]);

  function pickVehicle(id: string) {
    const v = vehicles.find((x) => x.id === Number(id));
    setVehicleId(id ? Number(id) : "");
    // Propone el precio del auto; quien carga lo puede cambiar.
    if (v) setDailyRate(String(v.dailyRate));
  }

  function changePriceMode(fixed: boolean) {
    // Al pasar a total, arranca del importe que ya estaba calculado.
    if (fixed && !fixedPrice && quote) setAgreedTotal(String(quote.baseAmount));
    setFixedPrice(fixed);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!locked && !customer) return setError("Elegí un cliente");
    if (!locked && driver && driver.id === customer?.id) return setError("El conductor adicional tiene que ser otra persona");
    if (!locked && vehicleId === "") return setError("Elegí un vehículo");
    setSaving(true);
    const common = {
      invoiced,
      pickupLocation,
      returnLocation,
      notes,
    };
    const body = locked
      ? common
      : {
          ...common,
          customerId: customer!.id,
          additionalDriverId: driver?.id ?? null,
          vehicleId,
          startAt: startIso,
          endAt: endIso,
          ...price,
        };
    const firstPayment = Number(initialPayment) > 0 ? { initialPayment: Number(initialPayment), initialPaymentMethod } : {};
    try {
      onSaved(rental ? await api.patch<RentalDetail>(`/rentals/${rental.id}`, body) : await api.post<RentalDetail>("/rentals", { ...body, ...firstPayment }));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div className="flex flex-col gap-4 lg:col-span-2">
        {error && <Alert>{error}</Alert>}
        {locked && <Alert kind="info">El auto ya fue entregado: solo se pueden cambiar los lugares, las notas y si está facturado.</Alert>}

        <Card title="Cliente">
          <CustomerPicker value={customer} onChange={setCustomer} disabled={locked} />
        </Card>

        <Card title="Conductor adicional (opcional)">
          <CustomerPicker value={driver} onChange={setDriver} disabled={locked} />
          <p className="mt-2 text-xs text-slate-500">Sale en el contrato. Se guarda como un cliente más, con su libreta y documentos.</p>
        </Card>

        <Card title="Fechas y vehículo">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Retiro *">
              <Input type="datetime-local" required={!locked} disabled={locked} value={startAt} onChange={(e) => setStartAt(e.target.value)} />
            </Field>
            <Field label="Devolución *">
              <Input type="datetime-local" required={!locked} disabled={locked} value={endAt} onChange={(e) => setEndAt(e.target.value)} />
            </Field>
            <Field
              label="Vehículo *"
              className="sm:col-span-2"
              hint={!locked && !datesOk ? "Primero elegí las fechas: se muestran solo los autos libres." : undefined}
            >
              {locked ? (
                <Input disabled value={`${rental!.vehicle.brand} ${rental!.vehicle.model} · ${rental!.vehicle.plate}`} />
              ) : (
                <Select
                  value={vehicleId}
                  onChange={(e) => pickVehicle(e.target.value)}
                  disabled={!datesOk}
                  placeholder={datesOk ? (vehicles.length ? "Elegí un vehículo" : "No hay autos libres en esas fechas") : "—"}
                  options={vehicles.map((v) => ({
                    value: v.id,
                    label: `${v.brand} ${v.model} · ${v.plate} · ${CATEGORY[v.category]} · ${money(v.dailyRate)}/día`,
                  }))}
                />
              )}
            </Field>
            {vehicleUnavailable && (
              <div className="sm:col-span-2">
                <Alert kind="warning">El vehículo elegido no está libre en esas fechas. Elegí otro o cambiá las fechas.</Alert>
              </div>
            )}
            <Field label="Lugar de retiro">
              <Input value={pickupLocation} onChange={(e) => setPickupLocation(e.target.value)} placeholder="Ej. oficina, aeropuerto…" />
            </Field>
            <Field label="Lugar de devolución">
              <Input value={returnLocation} onChange={(e) => setReturnLocation(e.target.value)} />
            </Field>
          </div>
        </Card>

        <Card title="Precio">
          <div className="mb-4 flex flex-wrap gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input type="radio" name="priceMode" disabled={locked} checked={!fixedPrice} onChange={() => changePriceMode(false)} /> Precio por día
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" name="priceMode" disabled={locked} checked={fixedPrice} onChange={() => changePriceMode(true)} /> Precio total
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {fixedPrice ? (
              <Field label="Total del alquiler *" hint="Sin peajes ni otros cargos. No cambia si cambiás las fechas">
                <Input type="number" min={0} step="0.01" required={!locked} disabled={locked} value={agreedTotal} onChange={(e) => setAgreedTotal(e.target.value)} />
              </Field>
            ) : (
              <Field label="Precio por día" hint="Se propone el del auto; podés cambiarlo">
                <Input type="number" min={0} step="0.01" disabled={locked} value={dailyRate} onChange={(e) => setDailyRate(e.target.value)} />
              </Field>
            )}
            {!rental && (
              <>
                <Field label="Entrega inicial" hint="Queda registrada como el primer pago">
                  <Input type="number" min={0} step="0.01" value={initialPayment} onChange={(e) => setInitialPayment(e.target.value)} placeholder="0" />
                </Field>
                <Field label="Medio de pago">
                  <Select value={initialPaymentMethod} onChange={(e) => setInitialPaymentMethod(e.target.value as PaymentMethod)} options={options(PAYMENT_METHOD)} />
                </Field>
              </>
            )}
          </div>

          <label className="mt-4 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={invoiced} onChange={(e) => setInvoiced(e.target.checked)} /> Ya se le facturó al cliente
          </label>
          <p className="mt-2 text-xs text-slate-500">Los peajes y otros cargos se agregan desde el detalle del alquiler.</p>
        </Card>

        <Card title="Notas internas">
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Card>
      </div>

      <div className="lg:sticky lg:top-4 lg:self-start">
        <Card title="Resumen">
          {locked && rental ? (
            <Summary days={rental.days} fixedPrice={rental.fixedPrice} dailyRate={rental.dailyRate} base={rental.baseAmount} extras={rental.extrasAmount} total={rental.total} currency={rental.currency} />
          ) : quote ? (
            <Summary days={quote.days} fixedPrice={quote.fixedPrice} dailyRate={quote.dailyRate} base={quote.baseAmount} extras={quote.extrasAmount} total={quote.total} currency={quote.currency} />
          ) : (
            <p className="text-sm text-slate-500">{quoteError ?? (missingTotal ? "Poné el total del alquiler." : "Elegí fechas y vehículo para ver el precio.")}</p>
          )}
          <Button type="submit" className="mt-4 w-full" loading={saving} disabled={vehicleUnavailable}>
            {rental ? "Guardar cambios" : "Crear reserva"}
          </Button>
        </Card>
      </div>
    </form>
  );
}

function Summary(p: { days: number; fixedPrice: boolean; dailyRate: number; base: number; extras: number; total: number; currency: string }) {
  const row = (label: string, value: string, strong = false) => (
    <div className={`flex justify-between py-1 text-sm ${strong ? "border-t border-slate-200 pt-2 text-base font-semibold" : ""}`}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
  return (
    <div>
      {row(`${p.days} día${p.days === 1 ? "" : "s"}${p.fixedPrice ? " · precio total" : ` × ${money(p.dailyRate, p.currency)}`}`, money(p.base, p.currency))}
      {p.extras !== 0 && row("Cargos extra", money(p.extras, p.currency))}
      {row("Total", money(p.total, p.currency), true)}
      {!p.fixedPrice && <p className="mt-2 text-xs text-slate-500">Se cobra por bloques de 24 h desde el retiro.</p>}
    </div>
  );
}
