"use client";

import { useMemo, useState, type FormEvent } from "react";
import { SLOTS, loadBookings, saveBookings, tableStatus, type DemoBooking, type SlotId } from "@/lib/availability";
import { TABLES, ZONES } from "@/lib/venue";
import { FloorMap } from "./floor-map";
import { RooftopScene } from "./scene/rooftop-scene";

const MAX_PARTY = Math.max(...TABLES.map((t) => t.capacity));

function isoDate(daysAhead: number) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatDate(iso: string) {
  return new Date(`${iso}T12:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
}

function supportsWebGL() {
  return document.createElement("canvas").getContext("webgl2") !== null;
}

export default function BookingApp() {
  const [date, setDate] = useState(() => isoDate(1));
  const [slotId, setSlotId] = useState<SlotId>("early-dinner");
  const [party, setParty] = useState(2);
  const [tableId, setTableId] = useState<string | null>(null);
  const [seatIndex, setSeatIndex] = useState(0);
  const [step, setStep] = useState<"choose" | "details" | "done">("choose");
  const [notice, setNotice] = useState("");
  const [guestName, setGuestName] = useState("");
  const [bookings, setBookings] = useState<DemoBooking[]>(loadBookings);
  const [webgl] = useState(supportsWebGL);

  const slot = SLOTS.find((s) => s.id === slotId)!;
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
    setGuestName(String(new FormData(event.currentTarget).get("name")).trim());
    const next = [...bookings, { tableId: table.id, date, slot: slotId }];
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
              {step === "done" ? "Back to rooftop" : "All tables"}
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

      <aside className="panel">
        <header>
          <h1>Crimson</h1>
          <p>Zamalek rooftop</p>
        </header>

        {step === "choose" && (
          <>
            <div className="field-row">
              <label>
                Date
                <input type="date" value={date} min={isoDate(1)} max={isoDate(90)} onChange={(e) => e.target.value && changeSearch({ date: e.target.value })} />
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
            <h2>Table {table.id}</h2>
            <p>{formatDate(date)}<br />{slot.label}, {slot.hours}<br />{party} {party === 1 ? "guest" : "guests"}</p>
            <label>Name<input name="name" required pattern=".*\S.*" autoComplete="name" /></label>
            <label>Phone<input name="phone" type="tel" required autoComplete="tel" /></label>
            <label>Email<input name="email" type="email" required autoComplete="email" /></label>
            <button type="submit" className="primary">Confirm reservation</button>
            <button type="button" className="ghost" onClick={() => setStep("choose")}>Change table or time</button>
          </form>
        )}

        {step === "done" && table && (
          <div className="details" role="status">
            <h2>Table {table.id} is yours, {guestName}</h2>
            <p>{formatDate(date)}<br />{slot.label}, {slot.hours}<br />{party} {party === 1 ? "guest" : "guests"}, {ZONES[table.zone]}</p>
            <p>This is a demo, so no real table was booked and your details were not sent or saved.</p>
            <button type="button" className="primary" onClick={() => selectTable(null)}>Book another table</button>
          </div>
        )}

        <footer>Unofficial concept demo. Not affiliated with the restaurant. The layout is approximate, and no real bookings are made. Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors.</footer>
      </aside>
    </main>
  );
}
