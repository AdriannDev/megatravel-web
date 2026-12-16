import { formatTitle } from "../../../lib/content/title-case";

export function TitlePreview({ value }: { value: string | string[] }) {
  const formatted = Array.isArray(value) ? value.map(formatTitle).join(", ") : formatTitle(value);
  if (!formatted || formatted === (Array.isArray(value) ? value.join(", ") : value)) return null;
  return <p role="status" className="text-xs font-normal wrap-anywhere text-mt-secondary">
    Se guardará como <strong className="text-mt-ink">{formatted}</strong>
  </p>;
}
