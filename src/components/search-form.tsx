"use client";

import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, type FormEvent } from "react";
import { SLOTS } from "@/lib/availability";
import { firstDate, lastDate } from "@/lib/search";
import { MAX_PARTY } from "@/lib/venue";

const never = () => () => {};

/** Dates depend on the visitor's clock, so they are filled in after the page has loaded. */
const useFirstDate = () => useSyncExternalStore(never, firstDate, () => "");

export function SearchForm() {
  const router = useRouter();
  const earliest = useFirstDate();
  const [chosen, setChosen] = useState("");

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
        <input name="date" type="date" required value={chosen || earliest} min={earliest || undefined} max={earliest ? lastDate() : undefined} onChange={(e) => setChosen(e.target.value)} />
      </label>
      <label>
        Time
        <select name="slot" defaultValue="early-dinner">
          {SLOTS.map((s) => <option key={s.id} value={s.id}>{s.label}, {s.hours}</option>)}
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
