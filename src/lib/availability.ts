import { cairoNow } from "./time";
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

const hoursOf = (time: string) => Number(time.slice(0, 2)) + Number(time.slice(3)) / 60;

/** Half-hourly arrivals; the last one leaves an hour before the sitting ends. Today's need half an hour's notice. */
export function arrivalTimes(id: SlotId, date: string): string[] {
  const { from, to } = slotById(id);
  const last = id === "dinner" ? 23.5 : to - 1;
  const now = cairoNow();
  if (date < now.date) return [];
  return Array.from({ length: (last - from) * 2 + 1 }, (_, i) => {
    const t = from + i / 2;
    return `${String(Math.floor(t)).padStart(2, "0")}:${t % 1 ? "30" : "00"}`;
  }).filter((time) => date > now.date || hoursOf(time) >= now.hours + 0.5);
}

export function isPast(booking: DemoBooking) {
  const now = cairoNow();
  return booking.date < now.date || (booking.date === now.date && hoursOf(booking.time) < now.hours);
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

const listeners = new Set<() => void>();
let stored: string | null = null;
let parsed: DemoBooking[] = [];
/** Used instead of storage when the browser blocks it; lasts until the page reloads. */
let unsaved: DemoBooking[] | null = null;

/** Returns the same array until the stored text changes, as useSyncExternalStore requires. */
export function loadBookings(): DemoBooking[] {
  if (unsaved) return unsaved;
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    if (text !== stored) {
      stored = text;
      const value: unknown = JSON.parse(text ?? "[]");
      parsed = Array.isArray(value) ? value : [];
    }
  } catch {
    parsed = [];
  }
  return parsed;
}

/** Stores the table and time only, in this browser. Guest details never leave the form. */
export function saveBookings(bookings: DemoBooking[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
  } catch {
    unsaved = bookings;
  }
  listeners.forEach((listener) => listener());
}

export function subscribeBookings(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function newReference(): string {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => letters[n % letters.length]).join("");
}
