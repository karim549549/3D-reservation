"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { formatTime, isPast, loadBookings, saveBookings, subscribeBookings, type DemoBooking } from "@/lib/availability";
import { downloadCalendarFile } from "@/lib/calendar";
import { formatDate } from "@/lib/search";
import { TABLES, ZONES } from "@/lib/venue";

export function ReservationList() {
  // Saved in this browser only, so there is nothing to show while the page is built.
  const bookings = useSyncExternalStore(subscribeBookings, loadBookings, () => null);
  const [cancelling, setCancelling] = useState<string | null>(null);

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
    saveBookings(loadBookings().filter((b) => b.ref !== ref));
    setCancelling(null);
  }

  const sorted = bookings.toSorted((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const upcoming = sorted.filter((b) => !isPast(b));
  const past = sorted.filter(isPast).reverse();

  const details = (b: DemoBooking) => {
    const table = TABLES.find((t) => t.id === b.tableId);
    return (
      <div>
        <h2>{formatDate(b.date)}, {formatTime(b.time)}</h2>
        <p>Table {b.tableId}{table && `, ${ZONES[table.zone]}`}. {b.party} {b.party === 1 ? "guest" : "guests"}. Reference {b.ref}.</p>
      </div>
    );
  };

  return (
    <>
      {upcoming.length === 0 ? (
        <div className="empty">
          <p>You have no upcoming reservations.</p>
          <Link href="/reserve" className="button">Reserve a table</Link>
        </div>
      ) : (
        <ul className="reservations">
          {upcoming.map((b) => (
            <li key={b.ref}>
              {details(b)}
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
          ))}
        </ul>
      )}
      {past.length > 0 && (
        <section className="past">
          <h2>Past</h2>
          <ul className="reservations">{past.map((b) => <li key={b.ref}>{details(b)}</li>)}</ul>
        </section>
      )}
    </>
  );
}
