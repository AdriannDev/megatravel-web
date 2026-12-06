import { notFound } from "next/navigation";

/** Spec 004 R16: static target of the proxy rewrite; prerendered as the uniform 404 of /programas/[codigo]. */
export default function UnavailableProgramPage() {
  notFound();
}
