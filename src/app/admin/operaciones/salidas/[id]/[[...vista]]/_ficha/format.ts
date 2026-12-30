// Prototype `formatTime` (operaciones-next/lib/operations.ts): date and time in Lima, es-PE.
const time = new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Lima" });

export const formatTime = (value: Date | string) => time.format(new Date(value));
