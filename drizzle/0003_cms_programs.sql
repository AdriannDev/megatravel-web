CREATE TABLE "program_related" (
	"program_id" uuid NOT NULL,
	"related_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	CONSTRAINT "program_related_program_id_related_id_pk" PRIMARY KEY("program_id","related_id"),
	CONSTRAINT "program_related_not_self" CHECK ("program_related"."program_id" <> "program_related"."related_id")
);
--> statement-breakpoint
CREATE TABLE "tour_catalog" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"body" text NOT NULL,
	"amount" numeric(10, 2),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	CONSTRAINT "tour_catalog_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "cruise_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	CONSTRAINT "cruise_lines_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "origins" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	CONSTRAINT "origins_name_unique" UNIQUE("name")
);
--> statement-breakpoint
ALTER TABLE "programs" ADD COLUMN "cruise_line_id" uuid;--> statement-breakpoint
ALTER TABLE "airlines" ADD COLUMN "iata" varchar(3);--> statement-breakpoint
ALTER TABLE "airlines" ADD COLUMN "color" text;--> statement-breakpoint
ALTER TABLE "airlines" ADD COLUMN "logo_key" text;--> statement-breakpoint
ALTER TABLE "countries" ADD COLUMN "iso2" char(2);--> statement-breakpoint
ALTER TABLE "countries" ADD COLUMN "flag_key" text;--> statement-breakpoint
ALTER TABLE "program_related" ADD CONSTRAINT "program_related_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_related" ADD CONSTRAINT "program_related_related_id_programs_id_fk" FOREIGN KEY ("related_id") REFERENCES "public"."programs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_related" ADD CONSTRAINT "program_related_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "program_related" ADD CONSTRAINT "program_related_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tour_catalog" ADD CONSTRAINT "tour_catalog_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tour_catalog" ADD CONSTRAINT "tour_catalog_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cruise_lines" ADD CONSTRAINT "cruise_lines_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cruise_lines" ADD CONSTRAINT "cruise_lines_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "origins" ADD CONSTRAINT "origins_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "origins" ADD CONSTRAINT "origins_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "program_related_related_id_idx" ON "program_related" USING btree ("related_id");--> statement-breakpoint
ALTER TABLE "programs" ADD CONSTRAINT "programs_cruise_line_id_cruise_lines_id_fk" FOREIGN KEY ("cruise_line_id") REFERENCES "public"."cruise_lines"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "airlines" ADD CONSTRAINT "airlines_iata_unique" UNIQUE("iata");--> statement-breakpoint
ALTER TABLE "countries" ADD CONSTRAINT "countries_iso2_unique" UNIQUE("iso2");--> statement-breakpoint
ALTER TABLE "airlines" ADD CONSTRAINT "airlines_color_hex" CHECK ("airlines"."color" ~ '^#[0-9A-Fa-f]{6}$');