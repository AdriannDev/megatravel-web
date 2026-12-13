import type { GeneralData } from "./general";

export const general: GeneralData = { id: "programa", title: "Circuito", mtpeCode: 10038, version: 7, state: "borrador" as const,
  days: 2, nights: 1, cities: [], destination: null, category: null, origin: null, cruiseLine: null, cruiseLineId: null,
  destinationId: null, categoryId: null, airRoute: null, flightLabel: null, bookingUrl: null, descriptionUrl: null,
  reelUrl: null, reelCaption: null, useGlobalConditions: false, legalNotice: null, relatedSubtitle: null,
  newBadgeEnabled: false, newBadgeLabel: null, newBadgeEndsOn: null, countries: [], airlines: [], zones: [], cardPromotions: [] };

/** Completeness of a program without content (every section pending). */
export const emptyProgress = { ready: 0, percentage: 0, sections: { general: "empty", departures: "empty", "media-resources": "empty",
  includes: "empty", itinerary: "empty", tables: "empty", optionals: "empty", passengers: "empty", "related-conditions": "empty" } } as const;
