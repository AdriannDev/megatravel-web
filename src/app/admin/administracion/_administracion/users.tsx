"use client";

import { Copy, KeyRound, LockOpen, Trash2, UserCheck, UserCog, UserMinus, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import type { Role } from "@/lib/auth/session";
import type { AdminUser } from "@/lib/auth/users";
import { roleLabel } from "../../_shell/role-label";
import { AdminDialog } from "../../_ui/dialog";
import { buttonDanger, buttonPrimary, buttonSecondary, field, pill } from "../../_ui/styles";
import { useToast } from "../../_ui/toast";
import { changeAdminUserRoleAction, createAdminUserAction, deleteAdminUserAction, resetAdminUserPasswordAction, setAdminUserActiveAction, unlockAdminUserAction } from "../_actions/usuarios/actions";

const roles: Role[] = ["administrador", "producto", "marketing", "ventas", "reservas"];
const operations = {
  role: { label: "Cambiar rol", icon: UserCog, effect: "Se cerrarán todas sus sesiones y se aplicarán los permisos del nuevo rol." },
  disable: { label: "Desactivar", icon: UserMinus, effect: "Se cerrarán todas sus sesiones y perderá el acceso al Panel." },
  enable: { label: "Reactivar", icon: UserCheck, effect: "La cuenta volverá a estar activa. Las sesiones cerradas no se recuperarán." },
  reset: { label: "Restablecer contraseña", icon: KeyRound, effect: "Se cerrarán todas sus sesiones y recibirá una contraseña temporal que deberá cambiar." },
  unlock: { label: "Desbloquear", icon: LockOpen, effect: "Se borrarán los intentos fallidos y podrá volver a iniciar sesión." },
  delete: { label: "Eliminar", icon: Trash2, effect: "Se eliminará la cuenta y se cerrarán sus sesiones. No se puede deshacer. Lo que creó se conserva y su nombre seguirá en el historial." },
};
type Operation = keyof typeof operations;
type Dialog = { kind: "create" } | { kind: Operation; user: AdminUser } | { kind: "password"; password: string; email: string };
const messages = {
  last_admin: "Debe quedar al menos un administrador activo con contraseña permanente",
  forbidden: "No tienes permiso para realizar esta acción.",
  validation: "Revisa los datos del usuario.",
  conflict: "La cuenta ha cambiado. Recarga la página para ver los datos actuales.",
  self: "No puedes eliminar tu propia cuenta.",
  in_use: "Esta cuenta tiene anulaciones o cierres registrados en Operaciones, o una subida de video en curso. Desactívala para quitarle el acceso.",
};
const dateTime = new Intl.DateTimeFormat("es-PE", {
  day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "America/Lima",
});

function accountState(user: AdminUser, now: number) {
  if (!user.active) return ["Desactivado", "bg-slate-100 text-mt-secondary"];
  if (user.lockedUntil && user.lockedUntil.getTime() > now) return ["Bloqueado", "bg-rose-50 text-rose-800"];
  if (user.mustChangePassword) return ["Cambio de contraseña pendiente", "bg-amber-50 text-amber-900"];
  return ["Activo", "bg-emerald-50 text-emerald-800"];
}

type Props = { users: AdminUser[]; currentId: string; now: number };

export function UsersPanel({ users, currentId, now }: Props) {
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [error, setError] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const [pending, start] = useTransition();
  const { toast } = useToast();
  const router = useRouter();
  const createButton = useRef<HTMLButtonElement>(null);
  const deleted = useRef(false);
  useEffect(() => {
    if (!dialog && deleted.current) {
      deleted.current = false;
      createButton.current?.focus();
    }
  }, [dialog]);
  const close = () => {
    setDialog(null);
    setError("");
    setCopyStatus("");
  };

  function save(data: FormData) {
    if (!dialog || dialog.kind === "password" || pending) return;
    const { kind } = dialog;
    const submit = () => {
      switch (dialog.kind) {
        case "create": return createAdminUserAction({ displayName: data.get("displayName"), email: data.get("email"), role: data.get("role") });
        case "role": return changeAdminUserRoleAction(dialog.user.id, data.get("role"));
        case "disable":
        case "enable": return setAdminUserActiveAction(dialog.user.id, dialog.kind === "enable");
        case "reset": return resetAdminUserPasswordAction(dialog.user.id);
        case "unlock": return unlockAdminUserAction(dialog.user.id);
        case "delete": return deleteAdminUserAction(dialog.user.id);
      }
    };
    setError("");
    start(async () => {
      const result = await submit().catch(() => null);
      if (!result) setError("No pudimos confirmar el cambio. Comprueba el estado de la cuenta antes de reintentar.");
      else if ("error" in result) {
        setError(result.error === "conflict" && kind === "create" ? "Ya existe una cuenta con este correo." : messages[result.error]);
      } else {
        if ("temporaryPassword" in result) {
          setDialog({ kind: "password", password: result.temporaryPassword, email: kind === "create" ? String(data.get("email")).trim() : dialog.user.email });
        } else {
          deleted.current = kind === "delete";
          close();
          toast(kind === "delete" ? "Usuario eliminado" : kind === "enable" ? "Cuenta reactivada" :
            kind === "unlock" ? "Cuenta desbloqueada" : "Cambios guardados");
        }
        router.refresh();
      }
    });
  }

  return <>
    <div className="flex justify-end">
      <button ref={createButton} type="button" className={buttonPrimary} onClick={() => setDialog({ kind: "create" })}>
        <UserPlus className="size-4" aria-hidden="true" />Crear usuario
      </button>
    </div>
    <div className="overflow-hidden rounded-2xl border border-mt-border bg-white">
      <table className="w-full table-fixed text-left text-xs wrap-anywhere text-mt-ink [&_td]:px-3 [&_td]:py-2 [&_th]:px-3 [&_th]:py-3">
        <caption className="sr-only">Usuarios del Panel</caption>
        <thead className="border-b border-mt-border bg-mt-canvas text-mt-secondary uppercase">
          <tr><th>Nombre</th><th className="w-1/5">Correo</th><th className="w-32">Rol</th><th className="w-36">Último acceso</th>
            <th className="w-40">Estado</th><th className="w-62 text-right">Acciones</th></tr>
        </thead>
        <tbody className="divide-y divide-mt-border">
          {users.map(user => {
            const [status, color] = accountState(user, now);
            const actions: Operation[] = ["role", user.active ? "disable" : "enable"];
            if (user.id !== currentId) actions.push("reset");
            if (status === "Bloqueado") actions.push("unlock");
            if (user.id !== currentId) actions.push("delete");
            return <tr key={user.id} className="hover:bg-mt-canvas">
              <td className="font-bold">{user.displayName || "Sin nombre"}</td>
              <td>{user.email}</td>
              <td>{roleLabel(user.role)}</td>
              <td>{user.lastLoginAt ? <time dateTime={user.lastLoginAt.toISOString()}>{dateTime.format(user.lastLoginAt)}</time>
                : <><span aria-hidden="true">—</span><span className="sr-only">Sin accesos registrados</span></>}</td>
              <td><span className={`${pill} border-transparent whitespace-normal! ${color}`}>{status}</span></td>
              <td><div className="flex justify-end">
                {actions.map(kind => {
                  const { icon: Icon, label } = operations[kind];
                  const name = `${label} · ${user.email}`;
                  return <button key={kind} type="button" aria-label={name} title={name} onClick={() => setDialog({ kind, user })}
                    className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl text-mt-secondary hover:bg-mt-blue-soft hover:text-mt-blue">
                    <Icon className="size-4" aria-hidden="true" />
                  </button>;
                })}
              </div></td>
            </tr>;
          })}
        </tbody>
      </table>
    </div>

    {dialog && (dialog.kind === "password" ?
      <AdminDialog key="password" title="Contraseña temporal" onClose={close} footer={<>
        <button type="button" className={buttonSecondary} onClick={close}>Cerrar</button>
        <button data-initial-focus type="button" className={buttonPrimary} onClick={async () => {
          try {
            await navigator.clipboard.writeText(dialog.password);
            setCopyStatus("Contraseña copiada");
          } catch {
            setCopyStatus("Selecciona la contraseña y cópiala manualmente.");
          }
        }}><Copy aria-hidden="true" className="size-4" />Copiar contraseña</button>
      </>}>
        <p className="text-sm wrap-anywhere">Entrégala directamente a <strong>{dialog.email}</strong>. Solo se muestra una vez y deberá cambiarla al iniciar sesión.</p>
        <code tabIndex={0} className="mt-4 block rounded-xl bg-mt-canvas p-3 text-sm wrap-anywhere select-all">{dialog.password}</code>
        <p role="status" className="mt-2 text-sm">{copyStatus}</p>
      </AdminDialog> :
      <AdminDialog key="edit" title={dialog.kind === "create" ? "Crear usuario" : operations[dialog.kind].label}
        onClose={close} busy={pending} alert={dialog.kind !== "create"} footer={<>
          <button type="button" data-initial-focus={dialog.kind !== "create" || undefined} disabled={pending} onClick={close} className={buttonSecondary}>Cancelar</button>
          <button type="submit" form="account" disabled={pending} className={dialog.kind === "disable" || dialog.kind === "delete" ? buttonDanger : buttonPrimary}>
            <span role="status">{pending ? "Guardando…" : dialog.kind === "create" ? "Crear usuario" : operations[dialog.kind].label}</span>
          </button>
        </>}>
        <form id="account" onSubmit={event => { event.preventDefault(); save(new FormData(event.currentTarget)); }}>
          <fieldset disabled={pending} className="grid gap-3 text-xs font-bold text-mt-secondary [&>label]:grid [&>label]:gap-1">
            {dialog.kind === "create" ? <>
              <label>Nombre<input data-initial-focus required name="displayName" autoComplete="name" className={field} /></label>
              <label>Correo corporativo<input required type="email" name="email" autoComplete="email" className={field} /></label>
            </> : <>
              <p className="text-sm wrap-anywhere text-mt-ink">{dialog.user.displayName || "Sin nombre"} · {dialog.user.email}</p>
              <p className="text-sm font-normal">{operations[dialog.kind].effect}</p>
            </>}
            {(dialog.kind === "create" || dialog.kind === "role") &&
              <label>Rol<select required className={field} name="role" defaultValue="">
                <option value="" disabled>Selecciona un rol</option>
                {roles.map(role => <option key={role} disabled={dialog.kind === "role" && role === dialog.user.role} value={role}>{roleLabel(role)}</option>)}
              </select></label>}
          </fieldset>
          {error && <p role="alert" className="mt-3 text-sm text-rose-800">{error}</p>}
        </form>
      </AdminDialog>)}
  </>;
}
