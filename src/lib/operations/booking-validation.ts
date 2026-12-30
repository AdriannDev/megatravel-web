export type BookingField = "agency" | "advisor" | "agencyCity" | "externalId" | "heldSeats" | "name" | "documentType" | "documentNumber";
export type BookingDocumentType = "dni" | "pasaporte" | "carnet_extranjeria";
type PassengerField = "name" | "documentType" | "documentNumber";
export type BookingFieldErrors = Partial<Record<BookingField | "passengers" | `passengers.${number}.${PassengerField}`, string>>;

const requiredMessages: Record<BookingField, string> = {
  agency: "Selecciona una agencia.",
  advisor: "Selecciona un asesor.",
  agencyCity: "Ingresa la ciudad de la agencia.",
  externalId: "Ingresa el N.º ID.",
  heldSeats: "Ingresa la cantidad de sillas.",
  name: "Ingresa el nombre y apellido.",
  documentType: "Selecciona el tipo de documento.",
  documentNumber: "Ingresa el número de documento.",
};

export function validateBookingField(
  field: BookingField,
  value: unknown,
  { required = false, documentType }: { required?: boolean; documentType?: BookingDocumentType } = {},
): string | undefined {
  if (value == null || (typeof value === "string" && !value.trim())) return required ? requiredMessages[field] : undefined;

  switch (field) {
    case "agency":
      if (typeof value !== "string" || value.trim().length > 80 || value.includes("\0")) return "Ingresa una agencia de hasta 80 caracteres.";
      break;
    case "advisor":
    case "agencyCity":
    case "name": {
      const label = typeof value === "string" ? value.normalize().trim() : "";
      const max = field === "name" ? 100 : 80;
      if (!label || label.length > max || !/\p{L}/u.test(label) || /[^\p{L}\p{M} .'’-]/u.test(label)) {
        return `Usa letras, espacios, apóstrofos, puntos o guiones (hasta ${max} caracteres).`;
      }
      break;
    }
    case "externalId":
      if (typeof value !== "string" || value.length > 20 || /\D/.test(value)) return "Ingresa de 1 a 20 dígitos.";
      break;
    case "heldSeats": {
      const seats = typeof value === "string" && !/\D/.test(value) ? Number(value) : value;
      if (typeof seats !== "number" || !Number.isInteger(seats) || seats < 1 || seats > 9999) {
        return "Ingresa un número entero entre 1 y 9999.";
      }
      break;
    }
    case "documentType":
      if (value !== "dni" && value !== "pasaporte" && value !== "carnet_extranjeria") return "Selecciona un tipo de documento válido.";
      break;
    case "documentNumber": {
      const number = typeof value === "string" ? value : "";
      if (documentType === "dni") {
        if (number.length !== 8 || /\D/.test(number)) return "El DNI debe tener 8 dígitos.";
      } else if (documentType === "carnet_extranjeria" || documentType === "pasaporte") {
        const min = documentType === "carnet_extranjeria" ? 9 : 6;
        if (number.length < min || number.length > 12 || /[^A-Za-z0-9]/.test(number)) return `Ingresa de ${min} a 12 letras o números.`;
      }
      break;
    }
  }
}
