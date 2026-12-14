import { History, Settings, Users } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ForbiddenError, requireRole } from "../../../lib/auth/dal";
import { listAdminUsers } from "../../../lib/auth/users";
import { listAdminAudit, listAdminAuditOptions } from "../../../lib/admin/audit";
import { can, PERMISSIONS } from "../../../lib/content/permissions";
import { getContentSettings } from "../../../lib/content/settings";
import { PageHeader } from "../_ui/page-header";
import { segmentedItem } from "../_ui/styles";
import { AuditHistory, historyUrl } from "./_administracion/history";
import { SettingsEditor } from "./_administracion/settings";
import { UsersPanel } from "./_administracion/users";

export const instant = false;

type Query = Record<string, string | string[] | undefined>;

export default async function AdministrationPage({ searchParams }: { searchParams: Promise<Query> }) {
  const session = await requireRole(...PERMISSIONS["audit.read"]).catch((error: unknown) => {
    if (error instanceof ForbiddenError) notFound();
    throw error;
  });
  const query = await searchParams;
  const tab = query.pestana;
  const settings = can("settings.write", session.role);
  const manage = can("users.manage", session.role);
  if (tab === undefined && !settings) redirect(historyUrl);
  if (tab !== undefined && tab !== "historial" && !(tab === "usuarios" && manage)) notFound();

  const filters = new URLSearchParams();
  if (tab === "historial") {
    for (const key of ["desde", "hasta", "responsable", "accion", "registro", "cursor"]) {
      const value = query[key];
      if (typeof value === "string" && value.trim()) filters.set(key, value.trim());
    }
  }
  const { desde, hasta, responsable, accion, registro, cursor } = Object.fromEntries(filters);
  const [values, users, history, options] = await Promise.all([
    tab === undefined ? getContentSettings() : null,
    manage ? listAdminUsers() : null,
    listAdminAudit(session, { from: desde, to: hasta, actor: responsable, action: accion, record: registro, cursor }),
    tab === "historial" ? listAdminAuditOptions(session) : null,
  ]);
  const tabs = [
    ...settings ? [{ id: undefined, href: "/admin/administracion", icon: Settings, label: "Configuración y Plantillas" }] : [],
    ...users ? [{ id: "usuarios", href: "/admin/administracion?pestana=usuarios", icon: Users, label: `Usuarios (${users.length})` }] : [],
    { id: "historial", href: historyUrl, icon: History, label: `Historial de cambios (${history.total})` },
  ];

  return <main className="grid min-w-0 grid-cols-1 gap-5 px-5 pt-6 pb-12">
    <PageHeader eyebrow="Gobierno y Control Operativo" title="Administración" id="admin-heading"
      description={settings ? "Plantillas globales de condiciones, permisos del equipo e historial en vivo." : "Historial de cambios de contenido."} />
    <nav aria-label="Administración" className="flex flex-wrap gap-2 border-b border-mt-border pb-3">
      {tabs.map(({ id, href, icon: Icon, label }) => <Link key={href} href={href} aria-current={tab === id ? "page" : undefined}
        className={`${segmentedItem} border border-mt-border bg-white hover:border-mt-blue aria-[current=page]:border-mt-blue aria-[current=page]:bg-mt-blue aria-[current=page]:text-white aria-[current=page]:shadow-xs`}>
        <Icon className="size-3.5" aria-hidden="true" />{label}
      </Link>)}
    </nav>
    {values && <SettingsEditor values={{
      whatsapp: values.whatsapp, contactLabel: values.contactLabel, generalTermsUrl: values.generalTermsUrl,
      defaultConditions: values.defaultConditions, defaultHotelNotes: values.defaultHotelNotes, defaultRateNotes: values.defaultRateNotes,
      defaultSupplementNotes: values.defaultSupplementNotes, legalNotice: values.legalNotice, version: values.version,
    }} />}
    {tab === "usuarios" && users && <UsersPanel users={users} currentId={session.userId} now={new Date().getTime()} />}
    {options && <AuditHistory history={history} options={options} filters={filters} />}
  </main>;
}
