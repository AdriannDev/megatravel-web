import { describe, expect, it } from "vitest";
import * as content from "./title-case";

describe("formatTitle", () => {
  it.each([
    ["  RUTA DE LOS ANDES  ", "Ruta de los Andes"],
    ["de la costa a los andes mtpe", "De la Costa a los Andes MTPE"],
    ["saint-jean-d’angély", "Saint-Jean-D’Angély"],
    ["puerto príncipe y o'higgins", "Puerto Príncipe y O'Higgins"],
    ["GRAN TOUR DE EUROPA (BY EXA)", "Gran Tour de Europa (by EXA)"],
    ["EUROPA EXPRESS (MAD/MAD)", "Europa Express (MAD/MAD)"],
    ["COREA (SEL)", "Corea (SEL)"],
    ["CARIBE Y CON ANTILLAS MSC III", "Caribe y con Antillas MSC III"],
    ["MI VIAJE: DE TÚNEZ A TÜRKİYE 4NTS", "Mi Viaje: De Túnez a Türkiye 4nts"],
    ["PARTE VI: DI QUE SÍ", "Parte VI: Di Que Sí"],
    ["  VIAJE\u00a0\tBY IATA Y UNESCO\nDE PERU\u0301  ", "Viaje by IATA y UNESCO de Perú"],
    ["MI Y MIX DI VI I V X L C D M", "Mi y Mix Di Vi I V X L C D M"],
    ["RUTA I V X L C D M", "Ruta I V X L C D M"],
    ["tomo i: volumen di, edición mi y capítulo mix", "Tomo I: Volumen DI, Edición MI y Capítulo MIX"],
    ["msc vi exa x: iii a iv y mmmcmxcix", "MSC VI EXA X: III a IV y MMMCMXCIX"],
    ["AVII IIII 4NTS XMSC (POR/LIM) (ABC-lim)", "Avii Iiii 4nts Xmsc (por/LIM) (Abc-Lim)"],
    ["TÜRKİYE Y TÜRKİ\u0307YE Y türki\u0307ye", "Türkiye y Türkiye y Türkiye"],
    ["\t\n", ""],
  ])("formats %j and is idempotent", (input, expected) => {
    expect(content.formatTitle(input)).toBe(expected);
    expect(content.formatTitle(expected)).toBe(expected);
  });
});
