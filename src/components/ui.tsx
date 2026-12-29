"use client";

import { createPortal } from "react-dom";
import Link from "next/link";
import { Children, cloneElement, isValidElement, useEffect, useRef } from "react";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";
const BTN: Record<ButtonVariant, string> = {
  primary: "bg-slate-900 text-white hover:bg-slate-700",
  secondary: "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50",
  danger: "bg-red-600 text-white hover:bg-red-500",
  ghost: "text-slate-700 hover:bg-slate-100",
};

export function Button({
  variant = "primary",
  className,
  loading,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; loading?: boolean }) {
  return (
    <button
      {...props}
      disabled={props.disabled || loading}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition max-sm:min-h-10 disabled:cursor-not-allowed disabled:opacity-50",
        BTN[variant],
        className,
      )}
    >
      {loading && <Spinner small />}
      {children}
    </button>
  );
}

export function LinkButton({
  href,
  variant = "primary",
  className,
  children,
}: {
  href: string;
  variant?: ButtonVariant;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cx("inline-flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition max-sm:min-h-10", BTN[variant], className)}
    >
      {children}
    </Link>
  );
}

// text-base en el celular: con letra más chica, el iPhone hace zoom solo al tocar un campo.
const inputClass =
  "w-full min-w-0 rounded-md border border-slate-300 bg-white px-3 py-2 text-base outline-none sm:text-sm focus:border-slate-500 focus:ring-2 focus:ring-slate-200 disabled:bg-slate-100";

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cx(inputClass, props.className)} />;
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} {...props} className={cx(inputClass, props.className)} />;
}

export function Select({
  options,
  placeholder,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { options: { value: string | number; label: string }[]; placeholder?: string }) {
  return (
    <select {...props} className={cx(inputClass, props.className)}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function Field({ label, hint, children, className }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cx("flex flex-col gap-1 text-sm", className)}>
      <span className="font-medium text-slate-700">{label}</span>
      {children}
      {hint && <span className="text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export type Tone = "orange" | "sky" | "violet" | "rose" | "emerald";
const CARD_TONE: Record<Tone, { card: string; header: string; title: string }> = {
  orange: { card: "border-orange-300 border-t-4 border-t-orange-500", header: "border-orange-200 bg-orange-50", title: "text-orange-900" },
  sky: { card: "border-sky-300 border-t-4 border-t-sky-500", header: "border-sky-200 bg-sky-50", title: "text-sky-900" },
  violet: { card: "border-violet-300 border-t-4 border-t-violet-500", header: "border-violet-200 bg-violet-50", title: "text-violet-900" },
  rose: { card: "border-rose-300 border-t-4 border-t-rose-500", header: "border-rose-200 bg-rose-50", title: "text-rose-900" },
  emerald: { card: "border-emerald-300 border-t-4 border-t-emerald-500", header: "border-emerald-200 bg-emerald-50", title: "text-emerald-900" },
};

/** `tone` le da color a la tarjeta, para distinguirla de las demás de un vistazo. */
export function Card({ title, actions, children, className, tone }: { title?: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode; className?: string; tone?: Tone }) {
  const t = tone && CARD_TONE[tone];
  return (
    <section className={cx("rounded-lg border bg-white", t ? t.card : "border-slate-200", className)}>
      {(title || actions) && (
        <header className={cx("flex items-center justify-between gap-2 rounded-t-md border-b px-3 py-3 sm:px-4", t ? t.header : "border-slate-100")}>
          {title && <h2 className={cx("font-semibold", t ? t.title : "text-slate-800")}>{title}</h2>}
          {actions}
        </header>
      )}
      <div className="p-3 sm:p-4">{children}</div>
    </section>
  );
}

export function Badge({ className, children }: { className?: string; children: React.ReactNode }) {
  return <span className={cx("inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium", className)}>{children}</span>;
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2 max-sm:w-full max-sm:*:grow">{actions}</div>}
    </div>
  );
}

export function Alert({ children, kind = "error" }: { children: React.ReactNode; kind?: "error" | "info" | "warning" }) {
  const styles = {
    error: "border-red-200 bg-red-50 text-red-800",
    info: "border-sky-200 bg-sky-50 text-sky-800",
    warning: "border-amber-200 bg-amber-50 text-amber-800",
  };
  return <div className={cx("rounded-md border px-3 py-2 text-sm", styles[kind])}>{children}</div>;
}

export function Spinner({ small }: { small?: boolean }) {
  return (
    <span
      className={cx("inline-block animate-spin rounded-full border-2 border-current border-t-transparent", small ? "h-3.5 w-3.5" : "h-6 w-6 text-slate-400")}
    />
  );
}

export function Loading() {
  return (
    <div className="flex justify-center py-16">
      <Spinner />
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-8 text-center text-sm text-slate-500">{children}</p>;
}

/** En el celular cada fila se ve como una ficha, con el título de cada columna al lado del dato. */
export function Table({ head, children }: { head: React.ReactNode[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <table className="w-full text-left text-sm max-sm:block">
        <thead className="border-b max-sm:hidden border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
          <tr>
            {head.map((h, i) => (
              <th key={i} className="whitespace-nowrap px-3 py-2 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 max-sm:block sm:divide-slate-100">
          {Children.map(children, (row) => (isValidElement<RowProps>(row) ? labelCells(row, head) : row))}
        </tbody>
      </table>
    </div>
  );
}

type RowProps = { className?: string; children?: React.ReactNode };
type TdProps = { children?: React.ReactNode; className?: string; label?: React.ReactNode };

/** Le pasa a cada celda el título de su columna. La primera es el encabezado de la ficha: tocarla en cualquier parte abre su link. */
function labelCells(row: React.ReactElement<RowProps>, head: React.ReactNode[]) {
  return cloneElement(
    row,
    { className: cx("max-sm:relative max-sm:block max-sm:py-2 max-sm:[&>td:first-child_a]:after:absolute max-sm:[&>td:first-child_a]:after:inset-0", row.props.className) },
    Children.map(row.props.children, (cell, i) => (i > 0 && isValidElement<TdProps>(cell) ? cloneElement(cell, { label: head[i] }) : cell)),
  );
}

export const Td = ({ children, className, label }: TdProps) => (
  <td className={cx("px-3 py-2 align-middle max-sm:flex max-sm:justify-between max-sm:gap-4 max-sm:py-1", className)}>
    {label && <span className="shrink-0 font-sans font-normal text-slate-500 sm:hidden">{label}</span>}
    <div className={cx("min-w-0 wrap-anywhere sm:contents", label ? "text-right" : "max-sm:text-base")}>{children}</div>
  </td>
);

export function Pagination({ page, limit, total, onChange }: { page: number; limit: number; total: number; onChange: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / limit));
  if (pages <= 1) return null;
  return (
    <div className="mt-3 flex items-center justify-end gap-2 text-sm">
      <Button variant="secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Anterior
      </Button>
      <span className="text-slate-600">
        Página {page} de {pages}
      </span>
      <Button variant="secondary" disabled={page >= pages} onClick={() => onChange(page + 1)}>
        Siguiente
      </Button>
    </div>
  );
}

// Modales abiertos, del primero al último: Escape cierra solo el de arriba.
const openModals: symbol[] = [];

/** `wide` es para formularios largos: no se cierra al tocar afuera, para no perder lo cargado. */
export function Modal({ title, open, onClose, wide, children }: { title: string; open: boolean; onClose: () => void; wide?: boolean; children: React.ReactNode }) {
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    if (!open) return;
    const id = Symbol();
    openModals.push(id);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && openModals.at(-1) === id && close.current();
    window.addEventListener("keydown", onKey);
    return () => {
      openModals.splice(openModals.indexOf(id), 1);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);
  if (!open) return null;
  // Va directo en <body> para que un formulario dentro del modal no quede anidado en el de la página.
  // React propaga los eventos igual a través del portal: se frena el submit para no enviar también ese otro.
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-2 sm:p-4 sm:pt-20"
      onMouseDown={wide ? undefined : onClose}
      onSubmit={(e) => e.stopPropagation()}
    >
      <div className={cx("w-full rounded-lg bg-white shadow-xl", wide ? "max-w-6xl" : "max-w-lg")} onMouseDown={(e) => e.stopPropagation()}>
        <header className="flex items-center justify-between gap-3 border-b px-3 py-3 sm:px-4">
          <h2 className="font-semibold">{title}</h2>
          <button type="button" onClick={onClose} className="-m-2 p-2 text-2xl leading-none text-slate-500 hover:text-slate-700" aria-label="Cerrar">
            ×
          </button>
        </header>
        <div className="p-3 sm:p-4">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

/** Fila "etiqueta: valor" para fichas de detalle. */
export function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col">
      <dt className="text-xs uppercase text-slate-500">{label}</dt>
      <dd className="text-sm text-slate-900">{children || "—"}</dd>
    </div>
  );
}
