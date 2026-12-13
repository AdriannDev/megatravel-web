import { beforeAll, expect, test, vi } from "vitest";
import { getDb } from "../../db/client";
import { bookings, departureOperations, departures, operationAttachments, operationNotes, passengers, programs } from "../../db/schema";
import { registerTestSchema } from "../../db/test-schema";
import type { Role } from "../auth/session";
import { departureDetail, type DeadlineView } from "./detail";

registerTestSchema();
const role = vi.hoisted(() => ({ current: "marketing" as Role }));
vi.mock(import("../auth/dal"), async (original) => {
  const dal = await original();
  return { ...dal, requireRole: async (...allowed: Role[]) => {
    if (!allowed.includes(role.current)) throw new dal.ForbiddenError();
    return { role: role.current, userId: "reader" };
  } };
});

let departureId: string;
beforeAll(async () => {
  vi.stubEnv("R2_ENDPOINT", "https://account.r2.cloudflarestorage.com");
  vi.stubEnv("R2_PRIVATE_BUCKET", "private-attachments-test");
  vi.stubEnv("R2_PRIVATE_ACCESS_KEY_ID", "private-key");
  vi.stubEnv("R2_PRIVATE_SECRET_ACCESS_KEY", "private-secret");
  const db = getDb();
  const [program] = await db.insert(programs).values({ mtpeCode: 19001, title: "Andes", days: 5, nights: 4 }).returning();
  const [departure] = await db.insert(departures).values({
    programId: program.id, date: "2099-04-10", quota: 4, quotaVisible: true, priceDouble: "1000",
  }).returning();
  departureId = departure.id;
  await db.insert(departureOperations).values({
    departureId, initialQuota: 5, opState: "abierta", type: "bloqueo", airLeadDays: 10, ptLeadDays: 15,
  });
  const [booking] = await db.insert(bookings).values({ departureId, agency: "Privada" }).returning();
  await db.insert(passengers).values({ bookingId: booking.id, name: "Ada", passport: "TEST98", birthDate: "2001-01-01" });
  await db.insert(operationNotes).values({ departureId, body: "Nota privada" });
  await db.insert(operationAttachments).values({
    departureId, name: "Documento.jpg", mime: "image/jpeg", storageKey: "private-document.jpg", bytes: 100, width: 15, height: 15,
  });
});

test.each(["administrador", "producto", "marketing", "reservas", "ventas"] as const)(
  "filters private detail for %s without losing operational totals",
  async (current) => {
    role.current = current;
    const detail = await departureDetail(departureId);
    const deadlines: Partial<DeadlineView>[] = [
      { label: "T/L aéreo", dueOn: "2099-03-31", id: null }, { label: "T/L PT", dueOn: "2099-03-26", id: null },
    ];
    expect(detail).toMatchObject({ row: { departureId, available: 4, notesCount: 1 }, deadlines });
    if (current === "marketing") {
      expect(detail).not.toHaveProperty("bookings");
      expect(JSON.stringify(detail)).not.toMatch(/TEST98|2001-01-01|Nota privada|private-document/);
    } else {
      expect(detail).toMatchObject({
        bookings: [{ passengers: [{ passport: "TEST98", birthDate: "2001-01-01" }] }],
        notes: [{ body: "Nota privada" }], attachments: [{ url: expect.stringContaining("X-Amz-Expires=300") }],
      });
    }
  },
);
