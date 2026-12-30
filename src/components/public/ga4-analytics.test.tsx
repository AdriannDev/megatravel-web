import Script from "next/script";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DetailFocus } from "../../app/programas/[codigo]/detail-focus";
import { mountHooks, type Element } from "../programs/detail/hook-harness";
import { WhatsAppContact } from "./whatsapp-contact";

vi.mock("react", { spy: true });
vi.mock("next/script", () => ({ default: () => null }));

const measurementId = "G-TEST123456";
const disabled = `ga-disable-${measurementId}`;
const home = { kind: "home", canonicalUrl: "https://travel.example/" } as const;
const program = { kind: "program", mtpe: 410, canonicalUrl: "https://travel.example/programas/410-lima" } as const;
const contact = { name: "contact_click", channel: "email" } as const;
const advertisingDenied = { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" } as const;
let analytics: typeof import("./ga4-analytics");
let privacy: typeof import("./privacy-state");
let browser: EventTarget & { location: URL; gtag: ReturnType<typeof vi.fn> } & Record<string, unknown>;
let cookies: string;
let cookieWrite: ReturnType<typeof vi.fn<(value: string) => void>>;
let storage: Map<string, string>;
let unmount: (() => void) | undefined;

beforeEach(async () => {
  vi.resetModules();
  vi.useFakeTimers();
  browser = Object.assign(new EventTarget(), {
    location: new URL(home.canonicalUrl),
    gtag: vi.fn(),
  }) as typeof browser;
  storage = new Map();
  browser.localStorage = {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  };
  vi.stubGlobal("window", browser);
  cookies = "";
  cookieWrite = vi.fn<(value: string) => void>(() => expect(browser[disabled]).toBe(true));
  vi.stubGlobal("document", Object.defineProperty(new EventTarget(), "cookie", { get: () => cookies, set: cookieWrite }));
  analytics = await import("./ga4-analytics");
  privacy = await import("./privacy-state");
  privacy.subscribePrivacy(() => {});
});

afterEach(() => {
  unmount?.();
  unmount = undefined;
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function mount(page: import("./ga4-analytics").AnalyticsPage | null = home, id: string | null = measurementId) {
  const loader = mountHooks(analytics.Ga4Analytics, { measurementId: id, page });
  unmount = loader.unmount;
  return loader;
}

function choose(accepted: boolean) {
  privacy.savePreferences({ analytics: accepted });
}

function events() {
  return browser.gtag.mock.calls.filter(([command]) => command === "event");
}

function loadHandler(script: Element): (event?: Event) => void {
  const { onLoad } = script.props;
  if (typeof onLoad !== "function") throw new Error("Expected a GA4 script load handler");
  return (event) => onLoad(event);
}

describe("Ga4Analytics", () => {
  it.each([null, "G-invalid&injected=true"])("leaves scripts and cookies alone with ID %s", (id) => {
    choose(true);
    expect(mount(home, id).tree).toBeNull();
    analytics.trackPublicEvent(contact);
    expect(browser.gtag).not.toHaveBeenCalled();
    expect(cookieWrite).not.toHaveBeenCalled();
  });

  it("discards pending and rejected events and mounts an accepted script after interactive", () => {
    const loader = mount();
    expect(loader.tree).toBeNull();
    analytics.trackPublicEvent(contact);
    choose(false);
    expect(loader.render()).toBeNull();
    expect(browser.gtag).not.toHaveBeenCalled();
    expect(cookieWrite).not.toHaveBeenCalled();
    choose(true);
    const script = loader.render();
    expect(script.type).toBe(Script);
    expect(script.props).toMatchObject({
      strategy: "afterInteractive", src: `https://www.googletagmanager.com/gtag/js?id=${measurementId}`,
    });
    expect(browser.gtag.mock.calls).toEqual([
      ["consent", "default", { ...advertisingDenied, analytics_storage: "denied" }],
    ]);
    loadHandler(script)(new Event("load"));
    expect(browser.gtag).toHaveBeenNthCalledWith(2, "consent", "update", {
      ...advertisingDenied, analytics_storage: "granted",
    });
    expect(browser.gtag).toHaveBeenCalledWith("config", measurementId, expect.objectContaining({
      send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
    }));
    expect(events()).toEqual([["event", "page_view", expect.objectContaining({ page_location: home.canonicalUrl })]]);
  });

  it("queues native Google tag commands when no other tag exists", () => {
    Reflect.deleteProperty(browser, "gtag");
    choose(true);
    const loader = mount();
    const queue = browser.dataLayer as IArguments[];
    expect(queue).toHaveLength(1);
    expect(Object.prototype.toString.call(queue[0])).toBe("[object Arguments]");
    expect(Array.from(queue[0]).slice(0, 2)).toEqual(["consent", "default"]);
    loadHandler(loader.tree)(new Event("load"));
    expect(queue.map((command) => command[0])).toEqual(["consent", "consent", "js", "config", "event"]);
  });

  it("stops before expiring GA cookies, remains stopped on navigation and resumes without replay", () => {
    choose(true);
    const loader = mount();
    loadHandler(loader.tree)(new Event("load"));
    cookies = "_ga=one; _ga_TEST123456=two; session=preserve";
    const callsBeforeRevocation = browser.gtag.mock.calls.length;
    choose(false);
    expect(browser[disabled]).toBe(true);
    expect(cookieWrite.mock.calls.map(([value]) => String(value))).toEqual([
      "_ga=; Max-Age=0; Path=/; Secure",
      "_ga=; Max-Age=0; Path=/; Secure; Domain=travel.example",
      "_ga_TEST123456=; Max-Age=0; Path=/; Secure",
      "_ga_TEST123456=; Max-Age=0; Path=/; Secure; Domain=travel.example",
    ]);
    cookies = "session=preserve";
    browser.location = new URL(program.canonicalUrl);
    expect(loader.render({ page: program })).toBeNull();
    analytics.trackPublicEvent(contact);
    expect(browser.gtag.mock.calls).toHaveLength(callsBeforeRevocation);
    choose(true);
    loader.render();
    expect(browser[disabled]).toBe(false);
    expect(events().map(([, name]) => name)).toEqual(["page_view", "program_view"]);
    analytics.trackPublicEvent(contact);
    expect(events().map(([, name]) => name)).toEqual(["page_view", "program_view", "contact_click"]);
  });

  it("ignores a late script load after withdrawal and emits one view on renewed permission", () => {
    choose(true);
    const loader = mount();
    const onLoad = loadHandler(loader.tree);
    choose(false);
    onLoad(new Event("load"));
    expect(browser.gtag).toHaveBeenCalledTimes(1);
    expect(events()).toHaveLength(0);
    choose(true);
    expect(events().map(([, name]) => name)).toEqual(["page_view"]);
    choose(false);
    choose(true);
    expect(events()).toHaveLength(1);
  });

  it("deduplicates views across remounts and client navigation without tracking anchors or filters", () => {
    choose(true);
    const loader = mount();
    loadHandler(loader.tree)(new Event("load"));
    browser.location = new URL("?search=private#anchor", home.canonicalUrl);
    loader.render({ page: null });
    loader.render({ page: { ...home } });
    loader.unmount();
    const remount = mount();
    expect(events()).toHaveLength(1);
    browser.location = new URL(program.canonicalUrl);
    remount.render({ page: program });
    browser.location = new URL(home.canonicalUrl);
    remount.render({ page: home });
    expect(events().map(([, name]) => name)).toEqual(["page_view", "program_view", "page_view"]);
  });

  it("keeps one program view when a fragment opens an accordion", () => {
    choose(true);
    browser.location = new URL(program.canonicalUrl);
    const loader = mount(program);
    loadHandler(loader.tree)(new Event("load"));
    const accordion = { open: false, removeAttribute: vi.fn() };
    Object.assign(document, { getElementById: (id: string) => id === "itinerario"
      ? { querySelector: () => accordion, scrollIntoView: vi.fn() } : null });
    const focus = mountHooks(DetailFocus, { code: program.mtpe });
    expect(accordion.open).toBe(false);
    browser.location.hash = "itinerario";
    browser.dispatchEvent(new Event("hashchange"));
    expect(accordion.open).toBe(true);
    loader.install();
    loader.render({ page: { ...program, canonicalUrl: browser.location.href } });
    expect(events()).toEqual([["event", "program_view", { page_location: program.canonicalUrl, mtpe: program.mtpe }]]);
    focus.unmount();
  });

  it("sends the program MTPE when the floating WhatsApp link is clicked with consent", async () => {
    const { PrivacyControls } = await import("./privacy-controls");
    choose(true);
    browser.location = new URL(program.canonicalUrl);
    const loader = mount(program);
    loadHandler(loader.tree)(new Event("load"));
    const controls = mountHooks(PrivacyControls, { analytics: { measurementId, page: program }, detail: true });
    const floating = WhatsAppContact({ href: "https://wa.me/12025550123?text=Consulta", desktopOnly: true });
    const anchor = Object.assign(new URL(floating?.props.href), { dataset: {} });
    const click = new Event("click", { cancelable: true });
    Object.defineProperty(click, "target", { value: { closest: () => anchor } });
    expect(document.dispatchEvent(click)).toBe(true);
    expect(events().at(-1)).toEqual(["event", "contact_click", {
      channel: "whatsapp", mtpe: program.mtpe, page_location: program.canonicalUrl,
    }]);
    expect(events()).toHaveLength(2);
    controls.unmount();
  });

  it("loads on the first eligible navigation when history updates after the page renders", () => {
    choose(true);
    browser.location = new URL("https://travel.example/privacidad");
    const loader = mount(null);
    expect(loader.render({ page: program })).toBeNull();
    expect(browser.gtag).not.toHaveBeenCalled();
    browser.location = new URL(program.canonicalUrl);
    loadHandler(loader.render())(new Event("load"));
    expect(events()).toEqual([["event", "program_view", { page_location: program.canonicalUrl, mtpe: 410 }]]);
  });

  it.each([
    { ...home, canonicalUrl: "invalid URL" },
    { ...home, canonicalUrl: "https://preview.example/" },
    { ...program, canonicalUrl: "https://travel.example/programas/410" },
    { ...program, canonicalUrl: "https://travel.example/programas/999-lima" },
    program,
    null,
  ])("keeps invalid, noncanonical or uncommitted page context silent (%j)", (page) => {
    choose(true);
    expect(mount(page).tree).toBeNull();
    expect(events()).toHaveLength(0);
  });

  it("sends only approved categories and the clean, current page context", () => {
    choose(true);
    browser.location = new URL(`${program.canonicalUrl}?email=person@example.com#phone`);
    const loader = mount({ ...program, canonicalUrl: browser.location.href });
    loadHandler(loader.tree)(new Event("load"));
    const page = { page_location: program.canonicalUrl, mtpe: 410 };
    const enriched = { ...contact, user_id: "person", email: "person@example.com", page_referrer: "https://private.example/" };
    analytics.trackPublicEvent(enriched);
    analytics.trackPublicEvent({ name: "download_click", type: "pdf" });
    analytics.trackPublicEvent({ name: "share_click", method: "native" });
    analytics.trackPublicEvent({ name: "share_click" });
    analytics.trackPublicEvent({ ...contact, channel: "person@example.com" } as unknown as typeof contact);
    analytics.trackPublicEvent({ ...contact, name: "unknown" } as unknown as typeof contact);
    expect(events()).toEqual([
      ["event", "program_view", page],
      ["event", "contact_click", { ...page, channel: "email" }],
      ["event", "download_click", { ...page, file_type: "pdf" }],
      ["event", "share_click", { ...page, method: "native" }],
      ["event", "share_click", page],
    ]);
    const commands = JSON.stringify(browser.gtag.mock.calls);
    expect(commands).not.toMatch(/user_id|person@example.com|private\.example|#phone/);
  });

  it("leaves public actions usable when the script fails to load or throws", () => {
    choose(true);
    const loader = mount();
    const onLoad = loadHandler(loader.tree);
    onLoad();
    expect(() => analytics.trackPublicEvent(contact)).not.toThrow();
    expect(events()).toHaveLength(0);
    onLoad(new Event("load"));
    browser.gtag.mockImplementation(() => { throw new Error("Tag blocked"); });
    expect(() => analytics.trackPublicEvent(contact)).not.toThrow();
  });
});
