import { readFileSync } from "node:fs";
import { strToU8, unzipSync, zipSync } from "fflate";

const xmlEscape = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const paragraph = (text: string) => `<w:p><w:r><w:rPr><w:b/></w:rPr><w:t xml:space="preserve">${xmlEscape(text)}</w:t></w:r></w:p>`;
const table = (rows: string[][]) => `<w:tbl>${rows.map((row) =>
  `<w:tr>${row.map((cell) => `<w:tc>${cell.split("\n").map(paragraph).join("")}</w:tc>`).join("")}</w:tr>`).join("")}</w:tbl>`;

type InternalFormatOptions = {
  header?: string[];
  departures?: string[];
  tickets?: string[];
  rateColumns?: string[];
  rateRows?: string[][];
  beforeRateTable?: string[];
  afterRateTable?: string[];
  tourRows?: string[][];
  tourColumns?: string[];
  hotelRows?: string[][];
  itineraryNotes?: string;
};

export function internalFormat({
  header = ["MTPE: 845321", "CIRCUITO DE LOS SAUCES (ABC)", "03 DÍAS / 02 NOCHES",
    " I PAISES      ", "Isla de Luz, Valle Dorado.", " CIUDADES:  Villa Lirio / XI’EL."],
  departures = ["Abril: 08, 18"],
  tickets = ["Boleto aéreo Puerto Alba / Villa Lirio / Puerto Alba vía Aerolínea Brisa, en clase económica."],
  rateColumns = ["Salida", "Retorno", "Doble / Triple", "Sencilla", "Niño (2 a 10 años)"],
  rateRows = [["08/04", "10/04", "USD 500", "USD 730", "USD 420"], ["18/04", "20/04", "USD 520", "USD 750", "USD 440"]],
  beforeRateTable = [],
  afterRateTable = ["Tarifas vigentes hasta el último día del mes.", "Precios por viajero."],
  tourRows = [["Jardines del Río 09/04", "Recorrido entre invernaderos", "USD 28"]],
  tourColumns = ["DETALLE", "DECRIPCIÓN", "PRECIO POR PAX."],
  hotelRows = [["Villa Lirio", "Posada de los Sauces", "Superior"]],
  itineraryNotes = "Notas importantes:",
}: InternalFormatOptions = {}) {
  const body = [
    ...[...header, "I SALIDAS: según fechas en detalle.", ...departures,
      "EL VIAJE INCLUYE:", ...tickets, "Vuelo Villa Lirio - Xi’el en clase turista.",
      "Traslado hasta la posada", "Nota: El traslado es compartido.",
      "EL VIAJE NO INCLUYE:", "Bebidas durante las comidas", "Nota: Consulta el precio del equipaje.",
      "\tITINERARIO DEL CIRCUITO", "SUJETO A CAMBIOS, por clima.", "*** Este programa podrá ajustarse.",
      "DIA 01 PUERTO ALBA – VILLA LIRIO", "Paseo por los jardines.",
      "Incluye: Guía local", "Inicio: 09:00h", "Nota: Llevar abrigo.", "EXCURSIÓN OPCIONAL: Invernadero.",
      "TOURS OPCIONALES:", "Visita vespertina al vivero.",
      "DÍA 02 – XI’EL", "Tarde libre.", "DIA 3 VILLA LIRIO – PUERTO ALBA", "Traslado de regreso.",
      itineraryNotes, "La última visita se confirma durante el viaje.",
      "\tTARIFAS ESPECIALES "].map(paragraph),
    ...beforeRateTable.map(paragraph),
    table([["PRECIOS EN DÓLARES AMERICANOS POR PERSONA\nSUJETOS A CAMBIOS"], rateColumns, ...rateRows]),
    ...afterRateTable.map(paragraph),
    ...["VISITAS Y EXCURSIONES", "Los recorridos comienzan en el alojamiento.",
      "TOURS OPCIONALES"].map(paragraph),
    table([["EXCURSIONES OPCIONALES – VILLA LIRIO"], tourColumns, ...tourRows]),
    table([["VUELOS PREVISTOS"], ["Tramo", "Horario"], ["Tramo A", "08:00"]]),
    table([["COBERTURA DEL SEGURO"], ["Cobertura", "Límite"], ["Equipaje", "USD 300"]]),
    paragraph("HOTELES PREVISTOS O SIMILARES"),
    table([["Ciudad", "Hotel", "Categoría"], ...hotelRows]),
    ...["NOTAS IMPORTANTES:", "El alojamiento está sujeto a confirmación.",
      "REQUISITOS INDISPENSABLES PARA LA RESERVACIÓN", "Presentar identificación vigente.",
      "CONDICIONES DE PAGO PARA CONFIRMAR RESERVA"].map(paragraph),
    table([["Al confirmar", "USD 80"], ["Veinte días antes", "Pagar el saldo."]]),
    ...["Se aplica un cargo administrativo.", "PAGO TOTAL: Se entrega un recibo."].map(paragraph),
    table([["POLÍTICAS DE CANCELACIÓN"], ["Una semana antes", "Se cobra la reserva."],
      ["Avisar con antelación."]]),
    ...["Cambios de Fecha: Según disponibilidad.", "Solicitar el cambio por escrito.",
      "REGLAS Y CONDICIONES GENERALES", "ITINERARIO", "DÍA 99 – TEXTO LEGAL", "Texto legal sobre el itinerario.",
      "HOTELES", "Texto legal sobre hoteles.", "VISITAS", "Texto legal sobre visitas.",
      "EQUIPAJE", "GRUPOS", "RESERVACIONES", "CONDICIONES Y FORMA DE PAGO"].map(paragraph),
  ].join("");
  const template = readFileSync(new URL("./anonymized-program.docx", import.meta.url));
  const xml = `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}</w:body></w:document>`;
  return zipSync({ ...unzipSync(template), "word/document.xml": strToU8(xml) });
}
