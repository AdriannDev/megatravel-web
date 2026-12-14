import type { DocumentKind, ProgramDocument } from "./program";

// Lazy loads keep the document libraries off the request path for missing or disabled resources.
export async function renderProgramDocument(
  document: ProgramDocument, kind: DocumentKind, checkDeadline: () => void,
): Promise<Buffer> {
  const render = kind === "word" ? (await import("./word")).renderWord : (await import("./pdf")).renderPdf;
  checkDeadline();
  return render(document, checkDeadline);
}
