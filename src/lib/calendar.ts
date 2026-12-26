import type { DemoBooking } from "./availability";
import { ADDRESS } from "./restaurant";

/** Downloads the reservation as a calendar file. Times have no zone, so they stay Cairo clock times. */
export function downloadCalendarFile(booking: DemoBooking) {
  const [hour, minute] = booking.time.split(":");
  const day = booking.date.replaceAll("-", "");
  const stamp = new Date().toISOString().replace(/[-:]|\.\d+/g, "");
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Rooftop concept demo//EN", "BEGIN:VEVENT",
    `UID:${booking.ref}@rooftop-demo`, `DTSTAMP:${stamp}`, `DTSTART:${day}T${hour}${minute}00`, "DURATION:PT2H",
    `SUMMARY:Demo booking: table ${booking.tableId} at Crimson`,
    `DESCRIPTION:Demo reservation ${booking.ref}. No real table is held.`,
    `LOCATION:${ADDRESS.replaceAll(",", "\\,")}`, "END:VEVENT", "END:VCALENDAR",
  ];
  const url = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: `table-${booking.tableId}.ics` });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
