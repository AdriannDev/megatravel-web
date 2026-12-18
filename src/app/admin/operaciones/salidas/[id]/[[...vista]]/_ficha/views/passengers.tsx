import { can } from "../../../../../../../../lib/content/permissions";
import type { FichaViewProps } from "../frame";
import { PassengerBoard } from "../passenger-board";

/** «Pasajeros» (spec 019 §2): the page only renders it with `bookings.view`; booking controls only with `bookings.write` (UX5). */
export function PassengersView({ detail, role }: FichaViewProps) {
  return <PassengerBoard detail={detail} canWrite={can("bookings.write", role)} />;
}
