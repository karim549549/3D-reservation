import type { Table } from "./venue";

export type Mood = "morning" | "day" | "sunset" | "night";

export const SLOTS = [
  { id: "breakfast", label: "Breakfast", hours: "8 AM – 1 PM", mood: "morning" },
  { id: "brunch", label: "Brunch", hours: "1 – 4 PM", mood: "day" },
  { id: "lunch", label: "Lunch", hours: "4 – 7 PM", mood: "day" },
  { id: "early-dinner", label: "Early dinner", hours: "7 – 10 PM", mood: "sunset" },
  { id: "dinner", label: "Dinner", hours: "10 PM – 1 AM", mood: "night" },
] as const satisfies readonly { id: string; label: string; hours: string; mood: Mood }[];

export type SlotId = (typeof SLOTS)[number]["id"];
export type TableStatus = "free" | "taken" | "small";
export type DemoBooking = { tableId: string; date: string; slot: SlotId };

const STORAGE_KEY = "rooftop-demo-bookings";

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

/** Availability is simulated: the same date and slot always give the same result. */
export function tableStatus(
  table: Table, date: string, slot: SlotId, party: number, bookings: DemoBooking[],
): TableStatus {
  const booked = bookings.some((b) => b.tableId === table.id && b.date === date && b.slot === slot);
  if (booked || hash(`${table.id}|${date}|${slot}`) < 0.3) return "taken";
  return table.capacity < party ? "small" : "free";
}

export function loadBookings(): DemoBooking[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Stores only the table, date and slot. Guest details never leave the form. */
export function saveBookings(bookings: DemoBooking[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
  } catch {
    // Storage can be blocked; the booking then lasts until the page reloads.
  }
}
