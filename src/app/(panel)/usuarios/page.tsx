"use client";

import { useState } from "react";
import { Alert, Badge, Button, Field, Input, Loading, Modal, PageHeader, Select, Table, Td } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { fmtDate, options, ROLE } from "@/lib/format";
import type { Role, User } from "@/lib/types";
import { useApi } from "@/lib/use-api";

export default function UsersPage() {
  const { isAdmin, user: me } = useAuth();
  const { data, error, loading, reload } = useApi(() => api.get<User[]>("/users"), []);
  const [editing, setEditing] = useState<User | "new" | null>(null);

  if (!isAdmin) return <Alert>Solo los administradores pueden ver esta sección.</Alert>;
  if (loading && !data) return <Loading />;

  return (
    <>
      <PageHeader
        title="Usuarios"
        subtitle="Personas que pueden entrar al sistema. Los usuarios no se borran: se desactivan."
        actions={<Button onClick={() => setEditing("new")}>Nuevo usuario</Button>}
      />
      {error && <Alert>{error}</Alert>}
      {data && (
        <Table head={["Nombre", "Email", "Rol", "Alta", "Estado", ""]}>
          {data.map((u) => (
            <tr key={u.id} className={u.active ? "" : "text-slate-400"}>
              <Td className="font-medium">
                {u.name}
                {u.id === me?.id && <span className="ml-1 text-xs text-slate-500">(vos)</span>}
              </Td>
              <Td>{u.email}</Td>
              <Td>{ROLE[u.role]}</Td>
              <Td>{fmtDate(u.createdAt)}</Td>
              <Td>
                {u.active ? (
                  <Badge className="border-emerald-300 bg-emerald-100 text-emerald-800">Activo</Badge>
                ) : (
                  <Badge className="border-slate-300 bg-slate-100 text-slate-500">Inactivo</Badge>
                )}
              </Td>
              <Td>
                <Button variant="ghost" className="px-2 py-1 text-xs" onClick={() => setEditing(u)}>
                  Editar
                </Button>
              </Td>
            </tr>
          ))}
        </Table>
      )}
      {editing && (
        <UserModal
          user={editing === "new" ? null : editing}
          isMe={editing !== "new" && editing.id === me?.id}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}
    </>
  );
}

function UserModal({ user, isMe, onClose, onSaved }: { user: User | null; isMe: boolean; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [role, setRole] = useState<Role>(user?.role ?? "EMPLOYEE");
  const [active, setActive] = useState(user?.active ?? true);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (user) {
        await api.patch(`/users/${user.id}`, { name, email, role, active, ...(password ? { password } : {}) });
      } else {
        await api.post("/users", { name, email, role, password });
      }
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={user ? `Editar ${user.name}` : "Nuevo usuario"} open onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        {error && <Alert>{error}</Alert>}
        <Field label="Nombre *">
          <Input required value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Email *">
          <Input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Rol" hint="Administrador: además gestiona usuarios y borra pagos.">
          <Select value={role} disabled={isMe} onChange={(e) => setRole(e.target.value as Role)} options={options(ROLE)} />
        </Field>
        <Field label={user ? "Nueva contraseña (dejar vacío para no cambiarla)" : "Contraseña *"} hint="Mínimo 8 caracteres">
          <Input type="password" required={!user} minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
        </Field>
        {user && !isMe && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} /> Activo (puede entrar al sistema)
          </label>
        )}
        <Button type="submit" loading={saving}>
          Guardar
        </Button>
      </form>
    </Modal>
  );
}
