import { notFound } from "next/navigation";
import ProgramNotFound from "../[codigo]/not-found";

// Resolve the status before streaming so social crawlers that bypass the prerender also get a 404.
export function generateMetadata(): never {
  notFound();
}

export default function UnavailableProgramPage() {
  return <ProgramNotFound />;
}
