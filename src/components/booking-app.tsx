"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import {
  SLOTS, arrivalTimes, formatTime, loadBookings, newReference, saveBookings, slotById, subscribeBookings, tableStatus, type DemoBooking,
} from "@/lib/availability";
import { downloadCalendarFile } from "@/lib/calendar";
import { firstDate, formatDate, inRange, isOpen, lastDate, parseSearch } from "@/lib/search";
import { MAX_PARTY, TABLES, ZONES, type ZoneId } from "@/lib/venue";
import { FloorMap } from "./floor-map";
import { RooftopScene } from "./scene/rooftop-scene";
import { SeatPicker } from "./seat-picker";

function supportsWebGL() {
  return document.createElement("canvas").getContext("webgl2") !== null;
}

const OCCASIONS = ["Birthday", "Anniversary", "Date night", "Business", "Other"];
const NO_GUEST = { time: "", name: "", phone: "", email: "", occasion: "", requests: "" };
const STEPS = ["choose", "details", "done"] as const;

export default function BookingApp() {
  // The address holds the search, table, seat and step, so Back and reload keep the guest's place.
  const params = useSearchParams();
  const search = parseSearch(params);
  const { date, slot: slotId, party } = search;
  const bookings = useSyncExternalStore(subscribeBookings, loadBookings);
  // Contact details stay in memory only: kept between steps, never put in the address or saved.
  const [guest, setGuest] = useState(NO_GUEST);
  const [dateDraft, setDateDraft] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<{ booking: DemoBooking; name: string } | null>(null);
  const [webgl] = useState(supportsWebGL);

  const slot = slotById(slotId);
  const statuses = Object.fromEntries(TABLES.map((t) => [t.id, tableStatus(t, date, slotId, party, bookings)]));
  const freeCount = Object.values(statuses).filter((s) => s === "free").length;

  // A link from one of the areas opens on its first free table.
  const area = params.get("area") as ZoneId | null;
  const areaTable = TABLES.find((t) => t.zone === area && statuses[t.id] === "free");
  const tableId = params.get("table") ?? areaTable?.id;
  const table = TABLES.find((t) => t.id === tableId) ?? null;
  const seat = Number(params.get("seat") ?? 1) - 1;
  const seatIndex = table?.looks[seat] ? seat : 0;
  const status = table ? statuses[table.id] : null;

  const asked = params.get("step");
  const done = asked === "done" && table && confirmed?.booking.tableId === table.id ? confirmed : null;
  const step = done ? "done" : asked === "details" && status === "free" ? "details" : "choose";

  function go(changes: Record<string, string | null>, mode: "push" | "replace" = "push") {
    const next = new URLSearchParams(window.location.search);
    const current = { date, slot: slotId, party: String(party), table: table?.id ?? null, area: null, ...changes };
    for (const [key, value] of Object.entries(current)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    window.history[mode === "push" ? "pushState" : "replaceState"](null, "", `?${next}`);
  }

  const selectTable = (id: string | null) => go({ table: id, seat: null, step: null });

  const panel = useRef<HTMLElement>(null);
  const previousStep = useRef(step);
  const previousTable = useRef(table?.id);
  useEffect(() => {
    // Nothing moves on arrival, only after the guest has done something.
    if (previousStep.current === step && previousTable.current === table?.id) return;
    previousTable.current = table?.id;
    const changed = previousStep.current !== step;
    previousStep.current = step;
    if (changed) {
      // Each step starts at its heading: phones scroll the page, wider screens scroll the panel.
      panel.current?.scrollTo(0, 0);
      window.scrollTo(0, 0);
    }
    // Keyboard and screen reader users follow along, including when the button they pressed has gone.
    if (changed || document.activeElement === document.body) {
      panel.current?.querySelector<HTMLElement>(changed || !table ? "h1" : ".table-card h2")?.focus({ preventScroll: true });
    }
  }, [step, table]);

  const times = arrivalTimes(slotId, date);

  function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!table) return;
    // The page may have been open long enough for the chosen time to pass.
    if (!arrivalTimes(slotId, date).includes(guest.time)) {
      setGuest({ ...guest, time: "" });
      return;
    }
    const booking = { ref: newReference(), tableId: table.id, date, slot: slotId, time: guest.time, party };
    setConfirmed({ booking, name: guest.name.trim() });
    saveBookings([...loadBookings(), booking]);
    go({ step: "done" }, "replace");
  }

  const field = (name: keyof typeof NO_GUEST) => ({
    name,
    value: guest[name],
    onChange: (e: { target: { value: string } }) => setGuest((g) => ({ ...g, [name]: e.target.value })),
  });

  const dateError = dateDraft !== null && !inRange(dateDraft);

  return (
    <main className="app">
      <aside className="panel" ref={panel}>
        <header>
          <Link href="/" className="wordmark">Crimson</Link>
          <Link href="/reservations">Your reservations</Link>
        </header>
        <ol className="steps" aria-label="Progress">
          {STEPS.map((s, i) => (
            <li key={s} aria-current={s === step ? "step" : undefined}>{["Table", "Details", "Confirmed"][i]}</li>
          ))}
        </ol>

        {step === "choose" && (
          <>
            <h1 tabIndex={-1}>Choose your table</h1>
            <div className="field-row">
              <label>
                Date
                <input
                  type="date" value={dateDraft ?? date} min={firstDate()} max={lastDate()} aria-invalid={dateError}
                  aria-describedby={dateError ? "date-error" : undefined}
                  onChange={(e) => {
                    // A date being typed passes through invalid values; only a bookable one is used.
                    const value = e.target.value;
                    setDateDraft(inRange(value) ? null : value);
                    if (inRange(value)) go({ date: value, step: null }, "replace");
                  }}
                  onBlur={() => setDateDraft(null)}
                />
              </label>
              <label>
                Guests
                <select value={party} onChange={(e) => go({ party: e.target.value, step: null }, "replace")}>
                  {Array.from({ length: MAX_PARTY }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
                </select>
              </label>
              {dateError && <p id="date-error" className="error">Pick a date from {formatDate(firstDate())} to {formatDate(lastDate())}.</p>}
            </div>
            <fieldset className="slots">
              <legend>Time</legend>
              {SLOTS.map((s) => (
                <button key={s.id} type="button" aria-pressed={s.id === slotId} disabled={!isOpen(s.id, date)} onClick={() => go({ slot: s.id, step: null }, "replace")}>
                  <span>{s.label}</span>
                  <small>{s.hours}</small>
                </button>
              ))}
            </fieldset>

            <p className="count" aria-live="polite">
              {area && ZONES[area] && !areaTable && !table && `No table in ${ZONES[area]} is free for ${party} at that time. `}
              {freeCount === 0 ? "No tables free. Try another time or date." : `${freeCount} ${freeCount === 1 ? "table" : "tables"} free for ${party}`}
            </p>
            <FloorMap statuses={statuses} selectedId={table?.id ?? null} onSelect={selectTable} />
            <p className="legend"><i data-status="free" /> Free <i data-status="taken" /> Taken <i data-status="small" /> Too small</p>
            {table && (
              <div className="table-card">
                <h2 tabIndex={-1}>Table {table.id} <span>{ZONES[table.zone]}, seats {table.capacity}</span></h2>
                <p className="view-note">{table.view}.</p>
                {status === "free" ? (
                  <button type="button" className="primary" onClick={() => go({ step: "details" })}>Reserve table {table.id}</button>
                ) : (
                  <p className="unavailable">
                    {status === "taken" ? "Taken for this sitting. Look around, then pick another time or table." : `Too small for ${party} guests.`}
                  </p>
                )}
              </div>
            )}
          </>
        )}

        {step === "details" && table && (
          <form onSubmit={confirm} className="details">
            <h1 tabIndex={-1}>Table {table.id}, {ZONES[table.zone]}</h1>
            <p>{formatDate(date)}, {slot.label.toLowerCase()}<br />{party} {party === 1 ? "guest" : "guests"}</p>
            <label>
              Arrival time
              <select {...field("time")} value={times.includes(guest.time) ? guest.time : ""} required>
                <option value="" disabled>Choose a time</option>
                {times.map((t) => <option key={t} value={t}>{formatTime(t)}</option>)}
              </select>
            </label>
            <label>Name<input {...field("name")} required pattern=".*\S.*" autoComplete="name" /></label>
            <label>
              Phone
              <input
                {...field("phone")} type="tel" required autoComplete="tel" pattern="(?=(\D*\d){7})\+?[\d \(\)\-]{7,20}"
                title="At least 7 digits. Spaces, dashes, brackets and a leading + are fine."
              />
            </label>
            <label>Email<input {...field("email")} type="email" required autoComplete="email" /></label>
            <label>
              Occasion (optional)
              <select {...field("occasion")}>
                <option value="">None</option>
                {OCCASIONS.map((o) => <option key={o}>{o}</option>)}
              </select>
            </label>
            <label>Allergies or requests (optional)<textarea {...field("requests")} rows={3} maxLength={400} /></label>
            <p className="fine">Demo only: your details stay on this page and are not sent to anyone.</p>
            <button type="submit" className="primary">Confirm reservation</button>
            <button type="button" className="ghost" onClick={() => go({ step: null })}>Change table or time</button>
          </form>
        )}

        {done && table && (
          <div className="details" role="status">
            <h1 tabIndex={-1}>Table {table.id} is yours, {done.name}</h1>
            <dl className="ticket">
              <div><dt>Date</dt><dd>{formatDate(done.booking.date)}</dd></div>
              <div><dt>Sitting</dt><dd>{slotById(done.booking.slot).label}</dd></div>
              <div><dt>Arrival</dt><dd>{formatTime(done.booking.time)}</dd></div>
              <div><dt>Guests</dt><dd>{done.booking.party}</dd></div>
              <div><dt>Where</dt><dd>{ZONES[table.zone]}</dd></div>
              <div><dt>Reference</dt><dd>{done.booking.ref}</dd></div>
            </dl>
            <p className="fine">This is a demo, so no real table was booked and your contact details were not sent or saved.</p>
            <button type="button" className="primary" onClick={() => downloadCalendarFile(done.booking)}>Add to calendar</button>
            <Link href="/reservations" className="ghost">View or cancel</Link>
            <button type="button" className="ghost" onClick={() => selectTable(null)}>Book another table</button>
          </div>
        )}

        <footer>Unofficial concept demo. Not affiliated with the restaurant. Availability is simulated, the layout is approximate, and no real bookings are made. Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors.</footer>
      </aside>

      <section className="stage" aria-label="3D view of the rooftop">
        {webgl ? (
          <RooftopScene mood={slot.mood} statuses={statuses} tableId={table?.id ?? null} seatIndex={seatIndex} onSelect={selectTable} />
        ) : (
          <p className="stage-message">This device can’t show the 3D view. You can still choose a table on the floor map.</p>
        )}
        {webgl && !table && <p className="stage-hint">Drag to look around. Pick a table to see its view.</p>}
        {webgl && table && (
          <div className="seat-bar">
            <button type="button" className="ghost" onClick={() => selectTable(null)}>
              All tables
            </button>
            <SeatPicker table={table} seatIndex={seatIndex} onSeat={(i) => go({ seat: String(i + 1) }, "replace")} />
          </div>
        )}
      </section>
    </main>
  );
}
