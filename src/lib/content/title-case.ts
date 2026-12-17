const CONNECTORS = new Set("a al by con de del e el en la las los o para por sin u y".split(" "));
const ACRONYMS = new Set(["mtpe", "iata", "unesco", "msc", "exa"]);
const SEQUENCE_WORDS = new Set(["parte", "tomo", "volumen", "edición", "capítulo"]);
const AMBIGUOUS_ROMANS = new Set(["di", "mi", "mix", "vi"]);
const ROMAN = /^m{0,3}(?:cm|cd|d?c{0,3})(?:xc|xl|l?x{0,3})(?:ix|iv|v?i{0,3})$/;

/** The save format for program titles, country names and visited cities (R7). */
export function formatTitle(input: string): string {
  let first = true;
  let previous = "";
  const formatWord = (word: string, code = false, apostrophe = false) => {
      const roman = !apostrophe && ROMAN.test(word) && ((word.length > 1 && !AMBIGUOUS_ROMANS.has(word))
      || SEQUENCE_WORDS.has(previous) || ACRONYMS.has(previous));
    previous = word;
    if (/^\p{N}/u.test(word)) return word;
    const capitalize = first || apostrophe || !CONNECTORS.has(word);
    first = false;
    if (ACRONYMS.has(word) || roman || (code && !CONNECTORS.has(word))) return word.toUpperCase();
    return capitalize ? word.replace(/^\p{L}/u, (letter) => letter === "ß" ? "ẞ" : letter.toLocaleUpperCase("es")) : word;
  };

  return input.trim().replace(/\s+/gu, " ").normalize("NFC")
    .replace(/İ/gu, "i").toLocaleLowerCase("es").replace(/i\u0307+/gu, "i")
    .replace(/\(([a-z]{3}(?:\/[a-z]{3})*)\)|[\p{L}\p{N}][\p{L}\p{M}\p{N}]*|:/gu, (token, codes: string | undefined, offset: number, text: string) => {
      if (token === ":") {
        first = true;
        previous = "";
        return token;
      }
      if (codes) return `(${codes.split("/").map((code) => formatWord(code, true)).join("/")})`;
        if (previous.length > 1 && /['’]/u.test(text[offset - 1] ?? "")) {
          previous = token;
          return token;
        }
      return formatWord(token, false, /^['’]\p{L}/u.test(text.slice(offset + token.length)));
    }).normalize("NFC");
}
