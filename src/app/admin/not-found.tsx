import Link from "next/link";
import { PageHeader } from "./_ui/page-header";
import { buttonPrimary } from "./_ui/styles";

export default function AdminNotFound() {
  return (
    <main className="grid justify-items-start gap-5 p-6 font-sans text-mt-ink">
      <PageHeader title="No encontramos esta sección o registro" />
      <Link href="/admin" className={buttonPrimary}>Volver al Panel</Link>
    </main>
  );
}
