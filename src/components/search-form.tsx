"use client";

import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { SLOTS, type SlotId } from "@/lib/availability";
import { firstDate, isOpen, lastDate } from "@/lib/search";
import { MAX_PARTY } from "@/lib/venue";

const never = () => () => {};

export function SearchForm() {
  const router = useRouter();
  const [slot, setSlot] = useState<SlotId>("early-dinner");
  const [chosen, setChosen] = useState("");
  // Dates depend on the clock, so they are filled in after the page has loaded.
  const earliest = useSyncExternalStore(never, () => firstDate(), () => "");
  const suggested = useSyncExternalStore(never, () => firstDate(slot), () => "");
  const date = chosen || suggested;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const query = new URLSearchParams([...data].map(([k, v]) => [k, String(v)]));
    router.push(`/reserve?${query}`);
  }

  return (
    <form className="search" action="/reserve" onSubmit={submit}>
      <label>
        Date
        <input name="date" type="date" required value={date} min={earliest || undefined} max={earliest ? lastDate() : undefined} onChange={(e) => setChosen(e.target.value)} />
      </label>
      <label>
        Time
        <select name="slot" value={slot} onChange={(e) => setSlot(e.target.value as SlotId)}>
          {SLOTS.map((s) => (
            <option key={s.id} value={s.id} disabled={!!chosen && !isOpen(s.id, chosen)}>{s.label}, {s.hours}</option>
          ))}
        </select>
      </label>
      <label>
        Guests
        <select name="party" defaultValue="2">
          {Array.from({ length: MAX_PARTY }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
        </select>
      </label>
      <button type="submit" className="primary">Find a table</button>
    </form>
  );
}
