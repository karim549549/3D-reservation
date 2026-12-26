import type { Table } from "./venue";

export type Mood = "morning" | "day" | "dusk" | "night";

export const SLOTS = [
  { id: "breakfast", label: "Breakfast", hours: "8 AM – 1 PM", mood: "morning", from: 8, to: 13 },
  { id: "brunch", label: "Brunch", hours: "1 – 4 PM", mood: "day", from: 13, to: 16 },
  { id: "lunch", label: "Lunch", hours: "4 – 7 PM", mood: "day", from: 16, to: 19 },
  { id: "early-dinner", label: "Early dinner", hours: "7 – 10 PM", mood: "dusk", from: 19, to: 22 },
  { id: "dinner", label: "Dinner", hours: "10 PM – 1 AM", mood: "night", from: 22, to: 24 },
] as const satisfies readonly { id: string; label: string; hours: string; mood: Mood; from: number; to: number }[];

export type SlotId = (typeof SLOTS)[number]["id"];
export type TableStatus = "free" | "taken" | "small";
export type DemoBooking = {
  ref: string;
  tableId: string;
  date: string;
  slot: SlotId;
  /** Arrival, as "20:30". */
  time: string;
  party: number;
};

export const slotById = (id: SlotId) => SLOTS.find((s) => s.id === id)!;

/** Half-hourly arrivals; the last one leaves an hour before the sitting ends. */
export function arrivalTimes(id: SlotId): string[] {
  const { from, to } = slotById(id);
  const last = id === "dinner" ? 23.5 : to - 1;
  return Array.from({ length: (last - from) * 2 + 1 }, (_, i) => {
    const t = from + i / 2;
    return `${String(Math.floor(t)).padStart(2, "0")}:${t % 1 ? "30" : "00"}`;
  });
}

export function formatTime(time: string): string {
  const [h, m] = time.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

const STORAGE_KEY = "rooftop-demo-bookings-v3";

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

/** Stores the table and time only, in this browser. Guest details never leave the form. */
export function saveBookings(bookings: DemoBooking[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
  } catch {
    // Storage can be blocked; the booking then lasts until the page reloads.
  }
}

export function newReference(): string {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => letters[n % letters.length]).join("");
}
