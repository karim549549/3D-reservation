import { SLOTS, type SlotId } from "./availability";
import { MAX_PARTY } from "./venue";

export type Search = { date: string; slot: SlotId; party: number };

export function isoDate(daysAhead: number) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export const firstDate = () => isoDate(1);
export const lastDate = () => isoDate(90);

export function formatDate(iso: string) {
  return new Date(`${iso}T12:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
}

/** Reads a search from the address bar, replacing anything missing or out of range. */
export function parseSearch(params: URLSearchParams): Search {
  const date = params.get("date") ?? "";
  const party = Number(params.get("party"));
  return {
    date: /^\d{4}-\d{2}-\d{2}$/.test(date) && date >= firstDate() && date <= lastDate() ? date : firstDate(),
    slot: SLOTS.find((s) => s.id === params.get("slot"))?.id ?? "early-dinner",
    party: Number.isInteger(party) && party >= 1 && party <= MAX_PARTY ? party : 2,
  };
}
