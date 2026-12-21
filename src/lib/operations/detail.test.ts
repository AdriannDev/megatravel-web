import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { beforeAll, expect, test, vi } from "vitest";
import { getDb } from "../../db/client";
import { bookings, departureOperations, departures, operationAttachments, operationDeadlines as storedDeadlines, operationNotes, passengerDocuments, passengers, programs, quotaMovements } from "../../db/schema";
import { registerTestSchema } from "../../db/test-schema";
import type { Role } from "../auth/session";
import { departureDetail, operationDeadlines, type DeadlineView } from "./detail";

registerTestSchema();
const role = vi.hoisted(() => ({ current: "marketing" as Role | null }));
vi.mock(import("@aws-sdk/s3-request-presigner"), { spy: true });
vi.mock(import("../auth/dal"), async (original) => {
  const dal = await original();
  return { ...dal, requireRole: async (...allowed: Role[]) => {
    if (!role.current || !allowed.includes(role.current)) throw new dal.ForbiddenError();
    return { role: role.current, userId: "reader" };
  } };
});

let departureId: string;
let deadlineId: string;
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
    departureId, initialQuota: 5, opState: "abierta", type: "bloqueo", airLeadDays: 10, ptLeadDays: 15, ptQty: "0045",
  });
  const [booking] = await db.insert(bookings).values({ departureId, agency: "Privada" }).returning();
  const [passenger] = await db.insert(passengers).values({ bookingId: booking.id, name: "Ada", birthDate: "2001-01-01" }).returning({ id: passengers.id });
  await db.insert(passengerDocuments).values({ passengerId: passenger.id, type: "pasaporte", number: "TEST98" });
  await db.insert(operationNotes).values({ departureId, body: "Nota privada" });
  await db.insert(operationAttachments).values({
    departureId, name: "Documento.jpg", mime: "image/jpeg", storageKey: "private-document.jpg", bytes: 100, width: 15, height: 15,
  });
  await db.insert(quotaMovements).values({ departureId, kind: "no_devuelto", delta: 0, reason: "Cupo conservado", origin: "operaciones" });
  const [deadline] = await db.insert(storedDeadlines).values([
    { departureId, label: "Pago terrestre", dueOn: "2099-04-05", version: 3 },
    { departureId, label: "T/L aéreo", dueOn: "2099-03-31", resolution: "Devuelto", closedAt: new Date("2099-03-30T10:00:00Z") },
  ]).returning({ id: storedDeadlines.id });
  deadlineId = deadline.id;
});

const operationsRoles = ["administrador", "producto", "marketing", "reservas", "ventas"] as const;
test.each(operationsRoles)(
  "filters private detail for %s without losing operational totals",
  async (current) => {
    role.current = current;
    const detail = await departureDetail(departureId);
    const deadlines: Partial<DeadlineView>[] = [
      { label: "T/L aéreo", dueOn: "2099-03-31", id: null, level: "done", resolution: "Devuelto", closedAt: "2099-03-30T10:00:00.000Z" },
      { label: "T/L PT", dueOn: "2099-03-26", id: null },
      { label: "Pago terrestre", dueOn: "2099-04-05", id: deadlineId },
    ];
    expect(detail).toMatchObject({ row: { departureId, available: 4, notesCount: 1, ptQty: "0045" }, deadlines, attachmentsUnavailable: false });
    if (current === "marketing") {
      expect(detail).not.toHaveProperty("bookings");
      expect(JSON.stringify(detail)).not.toMatch(/TEST98|2001-01-01|Nota privada|private-document/);
    } else {
      expect(detail).toMatchObject({
        bookings: [{ passengers: [{ documents: [{ type: "pasaporte", number: "TEST98" }], birthDate: "2001-01-01" }] }],
        notes: [{ body: "Nota privada" }], attachments: [{ url: expect.stringContaining("X-Amz-Expires=300") }],
      });
    }
  },
);

test("returns detail with other records when attachment signing fails", async () => {
  role.current = "producto";
  vi.mocked(getSignedUrl).mockRejectedValueOnce(new Error("private signing configuration"));
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    await expect(departureDetail(departureId)).resolves.toMatchObject({
      row: { departureId },
      movements: [{ reason: "Cupo conservado" }],
      deadlines: expect.arrayContaining([expect.objectContaining({ id: deadlineId })]),
      notes: [{ body: "Nota privada" }],
      attachments: [],
      attachmentsUnavailable: true,
      bookings: [{ passengers: [{ name: "Ada" }] }],
    });
    expect(log).toHaveBeenCalledOnce();
    expect(String(log.mock.calls[0])).not.toContain("private signing configuration");
  } finally {
    log.mockRestore();
  }
});

test.each(operationsRoles)("%s can read only the stored extra deadlines", async (current) => {
  role.current = current;
  expect(await operationDeadlines(departureId)).toEqual([
    { id: deadlineId, label: "Pago terrestre", dueOn: "2099-04-05", level: "outside", resolution: null, closedAt: null, version: 3 },
  ]);
});

test("returns no deadlines when operations.view is denied", async () => {
  role.current = null;
  expect(await operationDeadlines(departureId)).toEqual([]);
});
