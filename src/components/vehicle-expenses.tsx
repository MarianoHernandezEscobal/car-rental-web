"use client";

import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { EXPENSE_TYPE, fmtDate, localDay, money, options } from "@/lib/format";
import type { ExpenseType, VehicleExpense } from "@/lib/types";
import { useApi } from "@/lib/use-api";
import { Alert, Button, Card, Empty, Field, Input, Loading, Modal, Select, Table, Td } from "./ui";

/** Arreglos y otros gastos del auto que paga el negocio. */
export function VehicleExpenses({ vehicleId }: { vehicleId: number }) {
  const { isAdmin } = useAuth();
  const { data, error, reload } = useApi(() => api.get<VehicleExpense[]>(`/vehicles/${vehicleId}/expenses`), [vehicleId]);
  const [editing, setEditing] = useState<VehicleExpense | "new" | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function remove(expense: VehicleExpense) {
    if (!confirm(`¿Borrar el gasto de ${money(expense.amount)} del ${fmtDate(expense.date)}?`)) return;
    setActionError(null);
    try {
      await api.del(`/vehicle-expenses/${expense.id}`);
      await reload();
    } catch (e) {
      setActionError(errorMessage(e));
    }
  }

  return (
    <Card title="Gastos" actions={<Button variant="secondary" onClick={() => setEditing("new")}>Registrar gasto</Button>}>
      {(error || actionError) && (
        <div className="mb-4">
          <Alert>{error ?? actionError}</Alert>
        </div>
      )}
      {!data ? (
        !error && <Loading />
      ) : data.length === 0 ? (
        <Empty>Este vehículo no tiene gastos registrados.</Empty>
      ) : (
        <Table head={["Fecha", "Tipo", "Descripción", "Monto", "Cargado por", ""]}>
          {data.map((e) => (
            <tr key={e.id}>
              <Td className="whitespace-nowrap">{fmtDate(e.date)}</Td>
              <Td>{EXPENSE_TYPE[e.type]}</Td>
              <Td>{e.description || "—"}</Td>
              <Td className="whitespace-nowrap">{money(e.amount)}</Td>
              <Td className="text-slate-500">{e.createdBy?.name ?? "—"}</Td>
              <Td className="whitespace-nowrap">
                <button className="text-xs text-slate-600 hover:underline" onClick={() => setEditing(e)}>
                  Editar
                </button>
                {isAdmin && (
                  <button className="ml-3 text-xs text-red-600 hover:underline" onClick={() => remove(e)}>
                    Borrar
                  </button>
                )}
              </Td>
            </tr>
          ))}
        </Table>
      )}
      <Modal title={editing === "new" ? "Registrar gasto" : "Editar gasto"} open={editing !== null} onClose={() => setEditing(null)}>
        <ExpenseForm
          vehicleId={vehicleId}
          expense={editing === "new" || editing === null ? undefined : editing}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      </Modal>
    </Card>
  );
}

function ExpenseForm({ vehicleId, expense, onSaved }: { vehicleId: number; expense?: VehicleExpense; onSaved: () => void }) {
  const [type, setType] = useState<ExpenseType>(expense?.type ?? "REPAIR");
  const [date, setDate] = useState(expense?.date ?? localDay());
  const [amount, setAmount] = useState(expense ? String(expense.amount) : "");
  const [description, setDescription] = useState(expense?.description ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const body = { type, date, amount: Number(amount), description };
    try {
      if (expense) await api.patch(`/vehicle-expenses/${expense.id}`, body);
      else await api.post(`/vehicles/${vehicleId}/expenses`, body);
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      {error && <Alert>{error}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Tipo">
          <Select value={type} onChange={(e) => setType(e.target.value as ExpenseType)} options={options(EXPENSE_TYPE)} />
        </Field>
        <Field label="Fecha *">
          <Input type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
      </div>
      <Field label="Monto *">
        <Input type="number" required min={0.01} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
      </Field>
      <Field label="Descripción" hint="Cambio de aceite, cubiertas, seguro, patente…">
        <Input maxLength={255} value={description} onChange={(e) => setDescription(e.target.value)} />
      </Field>
      <Button type="submit" loading={saving}>
        Guardar gasto
      </Button>
    </form>
  );
}
