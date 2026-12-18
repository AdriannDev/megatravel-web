import { sql } from "drizzle-orm";
import { boolean, check, date, index, integer, pgEnum, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { users } from "../schema.ts";
import { audit, programs } from "./catalog.ts";

const timestamptz = (name: string) => timestamp(name, { withTimezone: true });

// Same database types as content_state and state_change_source in catalog.ts, declared here because, with catalog.ts
// as entry module, schema.ts runs this file before catalog.ts initialises its constants. schema.test.ts checks they match.
const contentState = pgEnum("content_state", ["borrador", "publicado", "retirado"]);
const stateChangeSource = pgEnum("state_change_source", ["manual", "automatico", "operaciones"]);

// Spec 005 §6: exactly the 6 folders of RF-68.
export const mediaFolder = pgEnum("media_folder", ["programas", "tours_opcionales", "experiencias_pasajeros", "aerolineas", "paises_banderas", "banners"]);
export const mediaKind = pgEnum("media_kind", ["image", "video"]);
export const mediaSource = pgEnum("media_source", ["r2", "external"]);
export const programMediaSlot = pgEnum("program_media_slot", ["hero", "card", "gallery", "visual", "itinerary", "passenger"]);
export const programDownloadKind = pgEnum("program_download_kind", ["word", "pdf", "social", "conditions"]);
export const programDownloadMode = pgEnum("program_download_mode", ["upload", "link", "auto"]);
export const bannerSlot = pgEnum("banner_slot", ["hero", "rompetrafico", "fin_catalogo", "fin_catalogo_contador", "popup"]);
// Spec 013 R1: popup variants.
export const popupFormat = pgEnum("popup_format", ["texto", "solo_imagen", "carrusel"]);
export const popupKind = pgEnum("popup_kind", ["promocion", "noticia"]);
export const popupFrequency = pgEnum("popup_frequency", ["sesion", "diaria"]);
export const syncStatus = pgEnum("sync_status", ["ok", "error"]);

const optionalMediaAssetId = (name = "media_asset_id") => uuid(name).references(() => mediaAssets.id, { onDelete: "restrict" });
const mediaAssetId = () => optionalMediaAssetId().notNull();

// R2 objects carry their key; external videos (YouTube/Vimeo) only their URL. R2 images also carry the width and SHA-256
// that optimizeImage returns (T5); R2 videos are only checked by HeadObject and their first 64 bytes, so neither applies.
export const mediaAssets = pgTable(
  "media_assets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    folder: mediaFolder("folder").notNull(),
    kind: mediaKind("kind").notNull(),
    source: mediaSource("source").notNull(),
    objectKey: text("object_key").unique(),
    externalUrl: text("external_url"),
    mimeType: text("mime_type").notNull(),
    bytes: integer("bytes").notNull(),
    width: integer("width"),
    height: integer("height"),
    sha256: text("sha256"),
    title: text("title").notNull(),
    alt: text("alt").notNull().default(""),
    tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
    ...audit(),
  },
  (table) => [
    check("media_assets_source_location", sql`(${table.source} = 'r2' AND ${table.objectKey} IS NOT NULL AND ${table.externalUrl} IS NULL) OR (${table.source} = 'external' AND ${table.externalUrl} IS NOT NULL AND ${table.objectKey} IS NULL AND ${table.kind} = 'video')`),
    check("media_assets_r2_image_metadata", sql`${table.source} = 'external' OR ${table.kind} = 'video' OR (${table.width} IS NOT NULL AND ${table.sha256} IS NOT NULL)`),
    check("media_assets_bytes_non_negative", sql`${table.bytes} >= 0`),
    check("media_assets_sha256_hex", sql`${table.sha256} ~ '^[0-9a-f]{64}$'`),
    index("media_assets_folder_created_at_idx").on(table.folder, table.createdAt.desc()),
  ],
);

// Spec 005 R3: one row per signed video PUT, consumed once by confirmVideoUpload (so a deleted key is never confirmed again).
export const mediaVideoUploads = pgTable(
  "media_video_uploads",
  {
    objectKey: text("object_key").primaryKey(),
    folder: mediaFolder("folder").notNull(),
    mimeType: text("mime_type").notNull(),
    bytes: integer("bytes").notNull(),
    expiresAt: timestamptz("expires_at").notNull(),
    createdBy: uuid("created_by").notNull().references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamptz("created_at").notNull().defaultNow(),
  },
  (table) => [
    check("media_video_uploads_mime_type", sql`${table.mimeType} IN ('video/mp4', 'video/webm')`),
    check("media_video_uploads_bytes_range", sql`${table.bytes} BETWEEN 1 AND 104857600`),
    index("media_video_uploads_expires_at_idx").on(table.expiresAt),
  ],
);

// hero, card and visual hold one asset per program; the other slots are ordered lists.
export const programMedia = pgTable(
  "program_media",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    programId: uuid("program_id").notNull().references(() => programs.id, { onDelete: "cascade" }),
    mediaAssetId: mediaAssetId(),
    slot: programMediaSlot("slot").notNull(),
    position: integer("position").notNull(),
    caption: text("caption").notNull().default(""),
    ...audit(),
  },
  (table) => [
    check("program_media_position_non_negative", sql`${table.position} >= 0`),
    uniqueIndex("program_media_single_slot_idx").on(table.programId, table.slot).where(sql`${table.slot} IN ('hero', 'card', 'visual')`),
    index("program_media_program_slot_position_idx").on(table.programId, table.slot, table.position),
    index("program_media_media_asset_id_idx").on(table.mediaAssetId),
  ],
);

// Specs 010 B5 and 006 B1: one configured download per program and kind.
export const programDownloads = pgTable(
  "program_downloads",
  {
    programId: uuid("program_id").notNull().references(() => programs.id, { onDelete: "cascade" }),
    kind: programDownloadKind("kind").notNull(),
    mode: programDownloadMode("mode").notNull(),
    objectKey: text("object_key"),
    externalUrl: text("external_url"),
    fileName: text("file_name"),
    mimeType: text("mime_type"),
    bytes: integer("bytes"),
    ...audit(),
  },
  (table) => [
    primaryKey({ columns: [table.programId, table.kind] }),
    check("program_downloads_mode", sql`
      (${table.mode} = 'link' AND ${table.externalUrl} IS NOT NULL AND ${table.objectKey} IS NULL
        AND ${table.fileName} IS NULL AND ${table.mimeType} IS NULL AND ${table.bytes} IS NULL)
      OR
      (${table.mode} = 'auto' AND ${table.kind} <> 'social' AND ${table.externalUrl} IS NULL AND ${table.objectKey} IS NULL
        AND ${table.fileName} IS NULL AND ${table.mimeType} IS NULL AND ${table.bytes} IS NULL)
      OR
      (${table.mode} = 'upload' AND ${table.externalUrl} IS NULL AND ${table.objectKey} IS NOT NULL
        AND ${table.fileName} IS NOT NULL AND ${table.mimeType} IS NOT NULL AND ${table.bytes} IS NOT NULL
        AND ${table.bytes} BETWEEN 1 AND 20971520
        AND (${table.kind} = 'word' AND ${table.mimeType} = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
          OR ${table.kind} IN ('pdf', 'conditions') AND ${table.mimeType} = 'application/pdf'))`),
  ],
);

// R5: active while publicado and today (settings.timezone) is within starts_on..ends_on when set.
export const banners = pgTable(
  "banners",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slot: bannerSlot("slot").notNull(),
    alt: text("alt").notNull(),
    title: text("title"),
    subtitle: text("subtitle"),
    // Spec 013 R1: null only for a popup that is not solo_imagen (banners_media_required).
    mediaAssetId: optionalMediaAssetId(),
    mobileMediaAssetId: optionalMediaAssetId("mobile_media_asset_id"),
    linkUrl: text("link_url"),
    eyebrow: text("eyebrow"),
    buttonLabel: text("button_label"),
    // Only used by fin_catalogo_contador.
    countdownEnabled: boolean("countdown_enabled").notNull().default(false),
    countdownEndsAt: timestamptz("countdown_ends_at"),
    // Only used by popup.
    popupFormat: popupFormat("popup_format"),
    popupKind: popupKind("popup_kind"),
    popupFrequency: popupFrequency("popup_frequency"),
    popupDelaySeconds: integer("popup_delay_seconds"),
    startsOn: date("starts_on"),
    endsOn: date("ends_on"),
    position: integer("position").notNull().default(1),
    state: contentState("state").notNull().default("borrador"),
    // ADR-005: optimistic concurrency.
    version: integer("version").notNull().default(1),
    ...audit(),
  },
  (table) => [
    check("banners_range_ordered", sql`${table.startsOn} IS NULL OR ${table.endsOn} IS NULL OR ${table.startsOn} <= ${table.endsOn}`),
    check("banners_position_positive", sql`${table.position} >= 1`),
    check("banners_countdown_slot", sql`${table.slot} = 'fin_catalogo_contador' OR (NOT ${table.countdownEnabled} AND ${table.countdownEndsAt} IS NULL)`),
    check(
      "banners_media_required",
      sql`(${table.slot} <> 'popup' AND ${table.mediaAssetId} IS NOT NULL) OR (${table.slot} = 'popup' AND (${table.popupFormat} <> 'solo_imagen' OR ${table.mediaAssetId} IS NOT NULL))`,
    ),
    check("banners_popup_delay_range", sql`${table.popupDelaySeconds} IS NULL OR ${table.popupDelaySeconds} BETWEEN 0 AND 60`),
    index("banners_slot_state_position_idx").on(table.slot, table.state, table.position),
  ],
);

// Spec 013 R1: the 3 slides of a carrusel popup, replaced as a whole with their banner.
export const bannerSlides = pgTable(
  "banner_slides",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bannerId: uuid("banner_id").notNull().references(() => banners.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    mediaAssetId: mediaAssetId(),
    eyebrow: text("eyebrow"),
    title: text("title"),
    message: text("message"),
    linkUrl: text("link_url"),
    buttonLabel: text("button_label"),
    ...audit(),
  },
  (table) => [
    check("banner_slides_position_range", sql`${table.position} BETWEEN 1 AND 3`),
    uniqueIndex("banner_slides_banner_id_position_idx").on(table.bannerId, table.position),
    index("banner_slides_media_asset_id_idx").on(table.mediaAssetId),
  ],
);

// R6: the latest 6 Mega Blog articles, replaced as a whole by each successful sync.
export const blogPosts = pgTable(
  "blog_posts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    guid: text("guid").notNull().unique(),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    category: text("category").notNull().default(""),
    articleUrl: text("article_url").notNull(),
    // R2 key of the optimised thumbnail: {env}/mega-blog/{hash}.webp.
    imageKey: text("image_key"),
    publishedAt: timestamptz("published_at"),
    position: integer("position").notNull(),
    syncedAt: timestamptz("synced_at").notNull().defaultNow(),
    ...audit(),
  },
  (table) => [check("blog_posts_position_range", sql`${table.position} BETWEEN 1 AND 6`)],
);

export const blogSyncRuns = pgTable("blog_sync_runs", {
  id: uuid("id").primaryKey().defaultRandom(),
  status: syncStatus("status").notNull(),
  source: stateChangeSource("source").notNull(),
  actor: text("actor").notNull(),
  itemsCount: integer("items_count").notNull().default(0),
  // Sanitised code only, never the raw error.
  errorCode: text("error_code"),
  ranAt: timestamptz("ran_at").notNull().defaultNow(),
  ...audit(),
});
