"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  SLOTS, arrivalTimes, formatTime, loadBookings, newReference, saveBookings, slotById, tableStatus, type DemoBooking, type SlotId,
} from "@/lib/availability";
import { downloadCalendarFile } from "@/lib/calendar";
import { firstDate, formatDate, lastDate, parseSearch } from "@/lib/search";
import { MAX_PARTY, TABLES, ZONES } from "@/lib/venue";
import { FloorMap } from "./floor-map";
import { RooftopScene } from "./scene/rooftop-scene";

function supportsWebGL() {
  return document.createElement("canvas").getContext("webgl2") !== null;
}

const OCCASIONS = ["Birthday", "Anniversary", "Date night", "Business", "Other"];

export default function BookingApp() {
  const params = useSearchParams();
  const [initial] = useState(() => parseSearch(params));
  const [bookings, setBookings] = useState<DemoBooking[]>(loadBookings);
  const [date, setDate] = useState(initial.date);
  const [slotId, setSlotId] = useState<SlotId>(initial.slot);
  const [party, setParty] = useState(initial.party);
  // A link from one of the areas opens on its first free table.
  const [tableId, setTableId] = useState<string | null>(() => TABLES.find(
    (t) => t.zone === params.get("area") && tableStatus(t, initial.date, initial.slot, initial.party, bookings) === "free",
  )?.id ?? null);
  const [seatIndex, setSeatIndex] = useState(0);
  const [step, setStep] = useState<"choose" | "details" | "done">("choose");
  const [notice, setNotice] = useState("");
  const [confirmed, setConfirmed] = useState<{ booking: DemoBooking; name: string } | null>(null);
  const [webgl] = useState(supportsWebGL);

  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    // Each step starts at its heading: phones scroll the page, wider screens scroll the panel.
    panel.current?.scrollTo(0, 0);
    window.scrollTo(0, 0);
  }, [step]);

  const slot = slotById(slotId);
  const table = TABLES.find((t) => t.id === tableId) ?? null;
  const statuses = useMemo(
    () => Object.fromEntries(TABLES.map((t) => [t.id, tableStatus(t, date, slotId, party, bookings)])),
    [date, slotId, party, bookings],
  );
  const freeCount = Object.values(statuses).filter((s) => s === "free").length;

  function selectTable(id: string | null) {
    setNotice("");
    setTableId(id);
    setSeatIndex(0);
    setStep("choose");
  }

  function changeSearch(next: { date?: string; slot?: SlotId; party?: number }) {
    const d = next.date ?? date;
    const s = next.slot ?? slotId;
    const p = next.party ?? party;
    setDate(d);
    setSlotId(s);
    setParty(p);
    const status = table && tableStatus(table, d, s, p, bookings);
    if (status && status !== "free") {
      selectTable(null);
      setNotice(status === "taken" ? `Table ${table.id} is taken at that time. ` : `Table ${table.id} is too small for ${p}. `);
    } else {
      setNotice("");
    }
  }

  function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!table) return;
    const form = new FormData(event.currentTarget);
    const booking = { ref: newReference(), tableId: table.id, date, slot: slotId, time: String(form.get("time")), party };
    const next = [...loadBookings(), booking];
    setConfirmed({ booking, name: String(form.get("name")).trim() });
    setBookings(next);
    saveBookings(next);
    setStep("done");
  }

  return (
    <main className="app">
      <section className="stage" aria-label="3D view of the rooftop">
        {webgl ? (
          <RooftopScene mood={slot.mood} statuses={statuses} tableId={tableId} seatIndex={seatIndex} onSelect={selectTable} />
        ) : (
          <p className="stage-message">This device can’t show the 3D view. You can still choose a table on the floor map.</p>
        )}
        {webgl && !table && <p className="stage-hint">Drag to look around. Pick a table to see its view.</p>}
        {webgl && table && (
          <div className="seat-bar">
            <button type="button" className="ghost" onClick={() => selectTable(null)}>
              All tables
            </button>
            <div className="seats" role="group" aria-label={`Seats at table ${table.id}`}>
              <span>Seat</span>
              {table.looks.map((_, i) => (
                <button key={i} type="button" aria-label={`View from seat ${i + 1}`} aria-pressed={i === seatIndex} onClick={() => setSeatIndex(i)}>
                  {i + 1}
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      <aside className="panel" ref={panel}>
        <header>
          <Link href="/" className="wordmark">Crimson</Link>
          <Link href="/reservations">Your reservations</Link>
        </header>
        <ol className="steps" aria-label="Progress">
          {(["choose", "details", "done"] as const).map((s, i) => (
            <li key={s} aria-current={s === step ? "step" : undefined}>{["Table", "Details", "Confirmed"][i]}</li>
          ))}
        </ol>

        {step === "choose" && (
          <>
            <h1>Choose your table</h1>
            <div className="field-row">
              <label>
                Date
                <input type="date" value={date} min={firstDate()} max={lastDate()} onChange={(e) => e.target.value && changeSearch({ date: e.target.value })} />
              </label>
              <label>
                Guests
                <select value={party} onChange={(e) => changeSearch({ party: Number(e.target.value) })}>
                  {Array.from({ length: MAX_PARTY }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
                </select>
              </label>
            </div>
            <fieldset className="slots">
              <legend>Time</legend>
              {SLOTS.map((s) => (
                <button key={s.id} type="button" aria-pressed={s.id === slotId} onClick={() => changeSearch({ slot: s.id })}>
                  <span>{s.label}</span>
                  <small>{s.hours}</small>
                </button>
              ))}
            </fieldset>

            <p className="count" aria-live="polite">
              {notice}
              {freeCount > 0 ? `${freeCount} tables free for ${party}` : "No tables free. Try another time or date."}
            </p>
            <FloorMap statuses={statuses} selectedId={tableId} onSelect={selectTable} />
            <p className="legend"><i data-status="free" /> Free <i data-status="taken" /> Taken <i data-status="small" /> Too small</p>
            {table && (
              <div className="table-card">
                <h2>Table {table.id}</h2>
                <p>{ZONES[table.zone]}, seats {table.capacity}. {table.view}.</p>
                <button type="button" className="primary" onClick={() => setStep("details")}>Reserve table {table.id}</button>
              </div>
            )}
          </>
        )}

        {step === "details" && table && (
          <form onSubmit={confirm} className="details">
            <h1>Table {table.id}, {ZONES[table.zone]}</h1>
            <p>{formatDate(date)}, {slot.label.toLowerCase()}<br />{party} {party === 1 ? "guest" : "guests"}</p>
            <label>
              Arrival time
              <select name="time">
                {arrivalTimes(slotId).map((t) => <option key={t} value={t}>{formatTime(t)}</option>)}
              </select>
            </label>
            <label>Name<input name="name" required pattern=".*\S.*" autoComplete="name" /></label>
            <label>Phone<input name="phone" type="tel" required autoComplete="tel" /></label>
            <label>Email<input name="email" type="email" required autoComplete="email" /></label>
            <label>
              Occasion (optional)
              <select name="occasion">
                <option value="">None</option>
                {OCCASIONS.map((o) => <option key={o}>{o}</option>)}
              </select>
            </label>
            <label>Allergies or requests (optional)<textarea name="requests" rows={3} maxLength={400} /></label>
            <p className="fine">Demo only: your details stay on this page and are not sent to anyone.</p>
            <button type="submit" className="primary">Confirm reservation</button>
            <button type="button" className="ghost" onClick={() => setStep("choose")}>Change table or time</button>
          </form>
        )}

        {step === "done" && table && confirmed && (
          <div className="details" role="status">
            <h1>Table {table.id} is yours, {confirmed.name}</h1>
            <dl className="ticket">
              <div><dt>Date</dt><dd>{formatDate(confirmed.booking.date)}</dd></div>
              <div><dt>Arrival</dt><dd>{formatTime(confirmed.booking.time)}</dd></div>
              <div><dt>Guests</dt><dd>{confirmed.booking.party}</dd></div>
              <div><dt>Where</dt><dd>{ZONES[table.zone]}</dd></div>
              <div><dt>Reference</dt><dd>{confirmed.booking.ref}</dd></div>
            </dl>
            <p className="fine">This is a demo, so no real table was booked and your contact details were not sent or saved.</p>
            <button type="button" className="primary" onClick={() => downloadCalendarFile(confirmed.booking)}>Add to calendar</button>
            <Link href="/reservations" className="ghost">View or cancel</Link>
            <button type="button" className="ghost" onClick={() => selectTable(null)}>Book another table</button>
          </div>
        )}

        <footer>Unofficial concept demo. Not affiliated with the restaurant. Availability is simulated, the layout is approximate, and no real bookings are made. Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors.</footer>
      </aside>
    </main>
  );
}
