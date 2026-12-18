import type { ProgramJson, PublicPromotion } from "./export";
import { type CatalogEntry, filterCatalogSnapshot, indexProgram } from "./public-catalog";
import type { CatalogPageResult, RawCatalogParams } from "./public-catalog-params";
import { parseCatalogParams } from "./public-catalog-params";
import { retirementDate, returnDate } from "./rules";

// Server-only. Fictitious home catalog to review the full design locally (HOME_DEMO_CATALOG=1 with an empty or unavailable
// catalog). Codes read «MTPE DEMO-n», images live in public/demo/ and every card action stays on the page.

/** Only with HOME_DEMO_CATALOG=1; never with a real catalog (the caller checks it). */
export const isHomeDemoEnabled = () => process.env.HOME_DEMO_CATALOG === "1";

/** Card links of the demo: no program page exists. */
export const HOME_DEMO_HREF = "#catalogo";

const cruise: PublicPromotion = { id: "demo-crucero", label: "Crucero Mega", color: "#092b47", style: "estandar", design: "crucero_mega" };
const holyWeek: PublicPromotion = { id: "demo-semana-santa", label: "Semana Santa", color: "#4c2673", style: "estandar", design: "semana_santa" };
const nationalHoliday: PublicPromotion = { id: "demo-fiestas", label: "Fiestas Patrias", color: "#b61022", style: "estandar", design: "fiestas_patrias" };
const flashSale: PublicPromotion = { id: "demo-flash", label: "Flash Sale", color: "#ff5420", style: "flash_sale", design: "generica" };

type Seed = {
  code: number; title: string; days: number; zone: string; countries: string[]; cities: string[]; image: string; alt: string;
  date: string; price: number; previous?: number; promotion?: PublicPromotion; lastSeats?: boolean; isNew?: boolean;
  airline: string; hotel: string; cruiseLine?: string;
  /** Card states of spec 017 R1: origin («Por confirmar» without it), destination, price condition and card promotion. */
  origin?: string; destination?: string; condition?: string; cardPromotion?: PublicPromotion;
};

const seeds: Seed[] = [
  { code: 1, title: "Estambul, Capadocia y Ciudades Imperiales", days: 17, zone: "Medio Oriente", countries: ["Turquía"],
    cities: ["Estambul", "Capadocia", "Pamukkale"], image: "estambul", alt: "Globos sobre Capadocia", date: "2027-01-14",
    price: 3199, previous: 3699, promotion: flashSale, airline: "Turkish Airlines", hotel: "Primera", origin: "Lima", destination: "Estambul" },
  { code: 2, title: "Mega Europa Especial", days: 17, zone: "Europa", countries: ["España", "Francia", "Italia"],
    cities: ["Madrid", "París", "Roma"], image: "europa", alt: "Monumentos de Europa", date: "2027-01-13", price: 2999,
    isNew: true, airline: "Iberia", hotel: "Turista superior", origin: "Lima", destination: "Madrid" },
  { code: 3, title: "Cancún y Riviera Maya", days: 7, zone: "Caribe", countries: ["México"], cities: ["Cancún", "Playa del Carmen"],
    image: "caribe", alt: "Playa del Caribe mexicano", date: "2027-03-26", price: 1290, previous: 1490, promotion: holyWeek,
    airline: "LATAM", hotel: "Todo incluido", origin: "Lima", destination: "Cancún", condition: "Por persona en habitación triple", cardPromotion: holyWeek },
  { code: 4, title: "Japón Clásico", days: 12, zone: "Asia", countries: ["Japón"], cities: ["Tokio", "Kioto", "Osaka"],
    image: "japon", alt: "Templo japonés entre cerezos", date: "2027-04-02", price: 4590, lastSeats: true,
    airline: "ANA", hotel: "Primera", destination: "Tokio" },
  { code: 5, title: "Crucero por el Mediterráneo", days: 10, zone: "Europa", countries: ["Italia", "Grecia"],
    cities: ["Roma", "Atenas", "Santorini"], image: "crucero", alt: "Crucero en el mar Mediterráneo", date: "2027-05-08",
    price: 2390, promotion: cruise, airline: "Iberia", hotel: "Camarote exterior", cruiseLine: "MSC Cruceros", origin: "Lima", destination: "Roma",
    condition: "Por persona en camarote doble exterior", cardPromotion: cruise },
  { code: 6, title: "Egipto Milenario", days: 11, zone: "Medio Oriente", countries: ["Egipto"], cities: ["El Cairo", "Luxor", "Asuán"],
    image: "egipto", alt: "Pirámides de Guiza", date: "2027-02-20", price: 2690, previous: 2990, promotion: flashSale,
    lastSeats: true, airline: "Egyptair", hotel: "Primera" },
  { code: 7, title: "Cusco y Machu Picchu", days: 5, zone: "Sudamérica", countries: ["Perú"], cities: ["Cusco", "Aguas Calientes"],
    image: "peru", alt: "Machu Picchu al amanecer", date: "2027-07-24", price: 890, promotion: nationalHoliday,
    airline: "LATAM", hotel: "Turista", origin: "Lima", destination: "Cusco", cardPromotion: nationalHoliday },
  { code: 8, title: "Dubái y Abu Dabi", days: 8, zone: "Medio Oriente", countries: ["Emiratos Árabes Unidos"],
    cities: ["Dubái", "Abu Dabi"], image: "dubai", alt: "Rascacielos de Dubái", date: "2027-02-11", price: 1990,
    isNew: true, lastSeats: true, airline: "Emirates", hotel: "Lujo", origin: "Lima", destination: "Dubái" },
  { code: 9, title: "Italia Romántica", days: 9, zone: "Europa", countries: ["Italia"], cities: ["Venecia", "Florencia", "Roma"],
    image: "italia", alt: "Canales de Venecia", date: "2027-06-05", price: 2190, previous: 2450, airline: "Iberia", hotel: "Primera" },
];

function program(seed: Seed): ProgramJson {
  return {
    code: seed.code, title: seed.title, days: seed.days, nights: seed.days - 1, zones: [seed.zone], countries: seed.countries,
    destination: seed.destination ?? null, origin: seed.origin ?? null,
    airlines: [seed.airline], cities: seed.cities, tier: null, flightLabel: null, airRoute: null,
    bookingUrl: null, descriptionUrl: null, embedUrl: null, reel: null, fromPrice: seed.price, cruiseLine: seed.cruiseLine ?? null,
    newBadge: seed.isNew ? { label: "NUEVO", endsOn: null } : null, cardPromotions: seed.cardPromotion ? [seed.cardPromotion] : [],
    cornerPromotion: seed.promotion?.style === "flash_sale" || seed.promotion?.style === "triple_incentivo" ? seed.promotion : null,
    departures: [{
      date: seed.date, returnDate: returnDate(seed.date, seed.days), priceDouble: seed.price, pricePrevious: seed.previous ?? null, quota: null,
      priceCondition: seed.condition ?? "Por persona en habitación doble", priority: seeds.length + 1 - seed.code,
      retirementDate: retirementDate({ date: seed.date, retirementLeadDays: 30 }),
      lastSeats: !!seed.lastSeats, promotion: seed.promotion ?? null,
    }],
    rates: [], supplements: [], itinerary: [], includes: [], excludes: [], requirements: [], conditions: [],
    hotels: seed.cities.map((city) => ({ country: seed.countries[0], city, hotel: "Hotel de muestra", category: seed.hotel })),
    optionalTours: [], hotelNotes: [], rateNotes: [], supplementNotes: [], legalNotice: null, relatedSubtitle: null,
  };
}

const snapshot: CatalogEntry[] = seeds.map((seed) => ({
  ...indexProgram(program(seed)),
  cardImage: { url: `/demo/card-${seed.image}.svg`, alt: seed.alt, width: 800, height: 800 },
}));

/** The demo catalog page for `raw`, with the real search, filters, sort and pagination. */
export function homeDemoCatalog(raw: RawCatalogParams): CatalogPageResult {
  return filterCatalogSnapshot(snapshot, parseCatalogParams(raw));
}

const banner = (id: string, slot: "hero" | "fin_catalogo" | "fin_catalogo_contador", title: string, file: string, width: number, height: number) => ({
  id, slot, alt: title, title, subtitle: null, eyebrow: null, buttonLabel: null, linkUrl: null, countdownEnabled: false, countdownEndsAt: null,
  startsOn: null, endsOn: null, position: 1, state: "publicado" as const, version: 1, updatedAt: new Date(0),
  media: { kind: "image" as const, url: `/demo/${file}`, alt: title, width, height }, mobileMedia: null,
  popupFormat: null, popupKind: null, popupFrequency: null, popupDelaySeconds: null, slides: [],
});

/** Hero and the end-of-catalog pair (900x640 + 640x640) of the demo. */
export const homeDemoBanners = {
  hero: [banner("demo-hero", "hero", "Banner principal de muestra", "hero-1600x300.webp", 1600, 300)],
  fin_catalogo: [banner("demo-grilla-1", "fin_catalogo", "Banner rectangular de muestra", "final-rectangular-900x640.webp", 900, 640)],
  fin_catalogo_contador: [banner("demo-grilla-2", "fin_catalogo_contador", "Banner cuadrado de muestra", "final-cuadrado-640x640.webp", 640, 640)],
};

const post = (guid: string, image: string, title: string, category: string, publishedAt: string | null) => ({
  guid: `demo-blog-${guid}`, title, summary: "", category, articleUrl: HOME_DEMO_HREF,
  publishedAt: publishedAt ? new Date(`${publishedAt}T00:00:00Z`) : null, imageUrl: `/demo/blog-${image}.svg`,
});

/** Six fictitious Mega Blog articles (960x600 local art); the caller uses them only without real articles. */
export const homeDemoBlogPosts = [
  post("1", "capacitacion", "Capacitaciones especiales de muestra junto a operadores internacionales", "Novedades Mega", "2026-11-27"),
  post("2", "clientes", "Artículo de muestra: cómo identificar a tus clientes para cerrar más ventas en temporada alta", "", null),
  post("3", "ventas", "Artículo de muestra: cómo dejar de perder ventas con un seguimiento ordenado", "", null),
  post("4", "famtrip", "Fam trip de muestra: agencias recorren Estambul y Capadocia", "Fam Trips", "2026-11-12"),
  post("5", "cruceros", "Temporada de cruceros de muestra: rutas por el Mediterráneo y el Caribe", "Cruceros", "2026-10-30"),
  post("6", "tendencias", "Tendencias de viaje de muestra para vender más en 2027", "", "2026-10-15"),
];
