import { SLOTS, arrivalTimes, type SlotId } from "./availability";
import { addDays, cairoNow } from "./time";
import { MAX_PARTY } from "./venue";

export type Search = { date: string; slot: SlotId; party: number };

export const isOpen = (slot: SlotId, date: string) => arrivalTimes(slot, date).length > 0;

/** Today, unless that sitting (or, with none named, every sitting) is already over. */
export function firstDate(slot?: SlotId) {
  const today = cairoNow().date;
  const open = slot ? isOpen(slot, today) : SLOTS.some((s) => isOpen(s.id, today));
  return open ? today : addDays(today, 1);
}

export const lastDate = () => addDays(cairoNow().date, 90);

export const inRange = (date: string) => /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= firstDate() && date <= lastDate();

export function formatDate(iso: string) {
  return new Date(`${iso}T12:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
}

/** Reads a search from the address bar, replacing anything missing or out of range. */
export function parseSearch(params: URLSearchParams): Search {
  const asked = SLOTS.find((s) => s.id === params.get("slot"))?.id;
  const requested = params.get("date") ?? "";
  const date = inRange(requested) ? requested : firstDate(asked ?? "early-dinner");
  const wanted = asked ?? "early-dinner";
  const slot = isOpen(wanted, date) ? wanted : (SLOTS.find((s) => isOpen(s.id, date))?.id ?? wanted);
  const party = Number(params.get("party"));
  return { date, slot, party: Number.isInteger(party) && party >= 1 && party <= MAX_PARTY ? party : 2 };
}
