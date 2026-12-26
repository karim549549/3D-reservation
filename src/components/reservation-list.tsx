"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatTime, loadBookings, saveBookings, type DemoBooking } from "@/lib/availability";
import { downloadCalendarFile } from "@/lib/calendar";
import { formatDate } from "@/lib/search";
import { TABLES, ZONES } from "@/lib/venue";

export function ReservationList() {
  const [bookings, setBookings] = useState<DemoBooking[] | null>(null);
  const [cancelling, setCancelling] = useState<string | null>(null);

  useEffect(() => {
    // Saved in this browser only, so it can't be read while the page is built.
    const frame = requestAnimationFrame(() => setBookings(loadBookings()));
    return () => cancelAnimationFrame(frame);
  }, []);

  if (!bookings) return null;
  if (bookings.length === 0) {
    return (
      <div className="empty">
        <p>You have no reservations on this device.</p>
        <Link href="/reserve" className="button">Reserve a table</Link>
      </div>
    );
  }

  function cancel(ref: string) {
    const next = loadBookings().filter((b) => b.ref !== ref);
    saveBookings(next);
    setBookings(next);
    setCancelling(null);
  }

  return (
    <ul className="reservations">
      {bookings.toSorted((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).map((b) => {
        const table = TABLES.find((t) => t.id === b.tableId);
        return (
          <li key={b.ref}>
            <div>
              <h2>{formatDate(b.date)}, {formatTime(b.time)}</h2>
              <p>Table {b.tableId}{table && `, ${ZONES[table.zone]}`}. {b.party} {b.party === 1 ? "guest" : "guests"}. Reference {b.ref}.</p>
            </div>
            {cancelling === b.ref ? (
              <div className="actions">
                <button type="button" className="primary" onClick={() => cancel(b.ref)}>Yes, cancel it</button>
                <button type="button" className="ghost" onClick={() => setCancelling(null)}>Keep it</button>
              </div>
            ) : (
              <div className="actions">
                <button type="button" className="ghost" onClick={() => downloadCalendarFile(b)}>Add to calendar</button>
                <button type="button" className="ghost" onClick={() => setCancelling(b.ref)}>Cancel</button>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
