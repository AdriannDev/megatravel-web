import { crc32 } from "node:zlib";
import { Inflate } from "fflate";
import { SaxesParser, type SaxesTagNS } from "saxes";

export const MAX_WORD_BYTES = 10 * 1024 * 1024;
export const WORD_TIMEOUT_MS = 5_000;
const MAX_ENTRIES = 256;
const MAX_XML_PART = 8 * 1024 * 1024;
const MAX_XML_TOTAL = 16 * 1024 * 1024;
// A small compressed input chunk also bounds the output allocated by a single Inflate callback.
const CHUNK_BYTES = 4 * 1024;
const END_RECORD = 0x06054b50;
const CENTRAL_RECORD = 0x02014b50;
const LOCAL_RECORD = 0x04034b50;
const DESCRIPTOR = 0x08074b50;
const COMPOUND_DOCUMENT = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
const TYPES_PART = "[Content_Types].xml";
const RELS_PART = "_rels/.rels";
const MAIN_PART = "word/document.xml";
const TYPES_NS = "http://schemas.openxmlformats.org/package/2006/content-types";
const RELS_NS = "http://schemas.openxmlformats.org/package/2006/relationships";
const OFFICE_REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument";
const STRICT_OFFICE_REL = "http://purl.oclc.org/ooxml/officeDocument/relationships/officeDocument";
const MAIN_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml";

const messages = {
  file_limit: "El archivo supera 10 MiB. Elige un Word más pequeño.",
  entry_limit: "El Word tiene demasiadas partes. Elige otro archivo.",
  xml_limit: "El contenido XML del Word supera el límite de lectura. Elige otro archivo.",
  timeout: "El análisis superó el tiempo disponible. Inténtalo de nuevo o elige otro archivo.",
  encrypted: "No se puede leer un archivo protegido. Guarda una copia .docx sin cifrado.",
  macros: "El archivo contiene macros. Guarda una copia como documento .docx sin macros.",
  invalid_zip: "El archivo no se pudo abrir como .docx. Guarda una nueva copia o elige otro archivo.",
  invalid_xml: "El contenido del Word no se pudo leer. Guarda una nueva copia o elige otro archivo.",
  invalid_document: "El archivo no contiene un documento de Word compatible. Elige otro .docx.",
};

export class WordReadError extends Error {
  constructor(readonly code: keyof typeof messages) {
    super(messages[code]);
  }
}

const invalidZip = () => new WordReadError("invalid_zip");

type ZipEntry = {
  name: string;
  method: number;
  crc: number;
  size: number;
  start: number;
  end: number;
  offset: number;
  next: number;
};

function endOfDirectory(zip: DataView) {
  // EOCD is fixed-size except for the optional 16-bit archive comment.
  for (let at = zip.byteLength - 22, min = Math.max(0, at - 0xffff); at >= min; at--) {
    if (zip.getUint32(at, true) === END_RECORD && at + 22 + zip.getUint16(at + 20, true) === zip.byteLength) return at;
  }
  throw invalidZip();
}

function readEntry(bytes: Uint8Array, zip: DataView, at: number, directory: number, end: number) {
  if (at + 46 > end || zip.getUint32(at, true) !== CENTRAL_RECORD) throw invalidZip();
  const flags = zip.getUint16(at + 8, true);
  if (flags & 0x2041) throw new WordReadError("encrypted");
  const method = zip.getUint16(at + 10, true);
  const crc = zip.getUint32(at + 16, true);
  const compressedSize = zip.getUint32(at + 20, true);
  const size = zip.getUint32(at + 24, true);
  const nameLength = zip.getUint16(at + 28, true);
  const nextEntry = at + 46 + nameLength + zip.getUint16(at + 30, true) + zip.getUint16(at + 32, true);
  const offset = zip.getUint32(at + 42, true);
  if (!nameLength || nextEntry > end || zip.getUint16(at + 34, true) !== 0 ||
      (method !== 0 && method !== 8) || (method === 0 && compressedSize !== size) ||
      offset + 30 > directory || zip.getUint32(offset, true) !== LOCAL_RECORD) throw invalidZip();

  const nameBytes = bytes.subarray(at + 46, at + 46 + nameLength);
  const name = new TextDecoder("utf-8", { fatal: true }).decode(nameBytes);
  const localFlags = zip.getUint16(offset + 6, true);
  if (localFlags & 0x2041) throw new WordReadError("encrypted");
  const start = offset + 30 + nameLength + zip.getUint16(offset + 28, true);
  const dataEnd = start + compressedSize;
  if (localFlags !== flags || zip.getUint16(offset + 8, true) !== method || zip.getUint16(offset + 26, true) !== nameLength ||
      dataEnd > directory || nameBytes.some((byte, index) => bytes[offset + 30 + index] !== byte)) throw invalidZip();

  let next = dataEnd;
  if (flags & 8) {
    // A data descriptor may optionally begin with a signature.
    if (next + 16 <= directory && zip.getUint32(next, true) === DESCRIPTOR && zip.getUint32(next + 4, true) === crc) next += 4;
    if (next + 12 > directory || zip.getUint32(next, true) !== crc ||
        zip.getUint32(next + 4, true) !== compressedSize || zip.getUint32(next + 8, true) !== size) throw invalidZip();
    next += 12;
  } else if (zip.getUint32(offset + 14, true) !== crc || zip.getUint32(offset + 18, true) !== compressedSize ||
      zip.getUint32(offset + 22, true) !== size) {
    throw invalidZip();
  }
  return { entry: { name, method, crc, size, start, end: dataEnd, offset, next }, nextEntry };
}

function readDirectory(bytes: Uint8Array, checkTime: () => void) {
  if (COMPOUND_DOCUMENT.every((value, index) => bytes[index] === value)) throw new WordReadError("encrypted");
  const zip = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const end = endOfDirectory(zip);
  const count = zip.getUint16(end + 10, true);
  if (count > MAX_ENTRIES) throw new WordReadError("entry_limit");
  const directory = zip.getUint32(end + 16, true);
  if (zip.getUint32(end + 4, true) !== 0 || zip.getUint16(end + 8, true) !== count || !count ||
      directory + zip.getUint32(end + 12, true) !== end) throw invalidZip();

  const entries = new Map<string, ZipEntry>();
  let at = directory;
  for (let index = 0; index < count; index++) {
    checkTime();
    const { entry, nextEntry } = readEntry(bytes, zip, at, directory, end);
    const key = entry.name.toLowerCase();
    if (entries.has(key)) throw invalidZip();
    if (/(?:^|\/)(?:vbaproject|vbadata)[^/]*$/i.test(key)) throw new WordReadError("macros");
    entries.set(key, entry);
    at = nextEntry;
  }
  let next = 0;
  for (const entry of [...entries.values()].sort((a, b) => a.offset - b.offset)) {
    if (entry.offset !== next) throw invalidZip();
    next = entry.next;
  }
  if (at !== end || next !== directory) throw invalidZip();
  return entries;
}

function createXmlReader(bytes: Uint8Array, entries: Map<string, ZipEntry>, checkTime: () => void) {
  let total = 0;
  return (name: string, parser: SaxesParser<{ xmlns: true }>) => {
    const entry = entries.get(name.toLowerCase());
    if (!entry || entry.name !== name) throw new WordReadError("invalid_document");
    let size = 0;
    let crc = 0;
    let decoder: TextDecoder | undefined;
    let prefix = new Uint8Array(0);

    const write = (chunk: Uint8Array, final: boolean) => {
      checkTime();
      size += chunk.length;
      total += chunk.length;
      if (size > MAX_XML_PART || total > MAX_XML_TOTAL) throw new WordReadError("xml_limit");
      crc = crc32(chunk, crc);
      if (!decoder) {
        const first = new Uint8Array(prefix.length + chunk.length);
        first.set(prefix);
        first.set(chunk, prefix.length);
        if (first.length < 4 && !final) {
          prefix = first;
          return;
        }
        const littleEndian = (first[0] === 0xff && first[1] === 0xfe) || (first[0] === 60 && first[1] === 0);
        const bigEndian = (first[0] === 0xfe && first[1] === 0xff) || (first[0] === 0 && first[1] === 60);
        decoder = new TextDecoder(littleEndian ? "utf-16le" : bigEndian ? "utf-16be" : "utf-8", { fatal: true });
        chunk = first;
      }
      try {
        for (let offset = 0; offset < chunk.length; offset += 16 * 1024) {
          checkTime();
          parser.write(decoder.decode(chunk.subarray(offset, offset + 16 * 1024), { stream: true }));
        }
        if (final) parser.write(decoder.decode()).close();
      } catch (error) {
        if (error instanceof WordReadError) throw error;
        throw new WordReadError("invalid_xml");
      }
    };

    parser.on("doctype", () => { throw new WordReadError("invalid_xml"); });

    const inflate = entry.method === 8 ? new Inflate(write) : null;
    try {
      if (entry.start === entry.end) write(new Uint8Array(), true);
      for (let offset = entry.start; offset < entry.end; offset += CHUNK_BYTES) {
        checkTime();
        const next = Math.min(entry.end, offset + CHUNK_BYTES);
        const chunk = bytes.subarray(offset, next);
        if (inflate) inflate.push(chunk, next === entry.end);
        else write(chunk, next === entry.end);
      }
    } catch (error) {
      if (error instanceof WordReadError) throw error;
      throw invalidZip();
    }
    if (size !== entry.size || crc !== entry.crc) throw invalidZip();
  };
}

function metadata(root: string, ns: string, onChild: (tag: SaxesTagNS) => void) {
  const parser = new SaxesParser({ xmlns: true });
  let depth = 0;
  parser.on("opentag", (tag) => {
    depth++;
    if (depth > 128) throw new WordReadError("xml_limit");
    if (depth === 1 && (tag.uri !== ns || tag.local !== root)) throw new WordReadError("invalid_document");
    if (depth === 2 && tag.uri === ns) onChild(tag);
  });
  parser.on("closetag", () => { depth--; });
  return parser;
}

export function readWordPackage(bytes: Uint8Array, main: SaxesParser<{ xmlns: true }>, checkTime: () => void) {
  if (bytes.length > MAX_WORD_BYTES) throw new WordReadError("file_limit");
  checkTime();
  let entries: Map<string, ZipEntry>;
  try {
    entries = readDirectory(bytes, checkTime);
  } catch (error) {
    if (error instanceof WordReadError) throw error;
    throw invalidZip();
  }

  const readXml = createXmlReader(bytes, entries, checkTime);
  let mainTypes = 0;
  readXml(TYPES_PART, metadata("Types", TYPES_NS, ({ local, attributes }) => {
    const type = attributes.ContentType?.value ?? "";
    if (/macroenabled|vbaproject/i.test(type)) throw new WordReadError("macros");
    if (local === "Override" && attributes.PartName?.value === "/" + MAIN_PART &&
        type.toLowerCase() === MAIN_TYPE) mainTypes++;
  }));

  let mainLinks = 0;
  readXml(RELS_PART, metadata("Relationships", RELS_NS, ({ local, attributes }) => {
    const type = attributes.Type?.value;
    if (local === "Relationship" && (type === OFFICE_REL || type === STRICT_OFFICE_REL) &&
        attributes.TargetMode?.value !== "External") {
      const target = attributes.Target?.value;
      if (target !== MAIN_PART && target !== "/" + MAIN_PART) throw new WordReadError("invalid_document");
      mainLinks++;
    }
  }));
  if (mainTypes !== 1 || mainLinks !== 1) throw new WordReadError("invalid_document");
  readXml(MAIN_PART, main);
}
