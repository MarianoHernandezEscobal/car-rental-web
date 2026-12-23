"use client";

import { useState } from "react";
import { Alert, Button, Card, Field, Info, Input, PageHeader } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ROLE } from "@/lib/format";

export default function AccountPage() {
  const { user } = useAuth();
  const [currentPassword, setCurrent] = useState("");
  const [newPassword, setNew] = useState("");
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState<{ kind: "error" | "info"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword !== confirm) return setMsg({ kind: "error", text: "Las contraseñas nuevas no coinciden" });
    setSaving(true);
    setMsg(null);
    try {
      await api.patch("/auth/password", { currentPassword, newPassword });
      setMsg({ kind: "info", text: "Contraseña actualizada" });
      setCurrent("");
      setNew("");
      setConfirm("");
    } catch (err) {
      setMsg({ kind: "error", text: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  if (!user) return null;
  return (
    <>
      <PageHeader title="Mi cuenta" />
      <div className="grid max-w-3xl gap-4">
        <Card title="Datos">
          <dl className="grid gap-4 sm:grid-cols-3">
            <Info label="Nombre">{user.name}</Info>
            <Info label="Email">{user.email}</Info>
            <Info label="Rol">{ROLE[user.role]}</Info>
          </dl>
        </Card>
        <Card title="Cambiar contraseña">
          <form onSubmit={submit} className="flex max-w-sm flex-col gap-4">
            {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
            <Field label="Contraseña actual">
              <Input type="password" required value={currentPassword} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" />
            </Field>
            <Field label="Nueva contraseña" hint="Mínimo 8 caracteres">
              <Input type="password" required minLength={8} value={newPassword} onChange={(e) => setNew(e.target.value)} autoComplete="new-password" />
            </Field>
            <Field label="Repetir nueva contraseña">
              <Input type="password" required minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" />
            </Field>
            <Button type="submit" loading={saving}>
              Cambiar contraseña
            </Button>
          </form>
        </Card>
      </div>
    </>
  );
}
