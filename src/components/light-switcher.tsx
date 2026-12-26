"use client";

import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { Mood, SlotId } from "@/lib/availability";
import day from "@/stills/hero-day.jpg";
import dusk from "@/stills/hero-dusk.jpg";
import morning from "@/stills/hero-morning.jpg";
import night from "@/stills/hero-night.jpg";

const TIMES: { mood: Mood; label: string; slot: SlotId; meal: string; image: StaticImageData }[] = [
  { mood: "morning", label: "Morning", slot: "breakfast", meal: "breakfast", image: morning },
  { mood: "day", label: "Afternoon", slot: "lunch", meal: "lunch", image: day },
  { mood: "dusk", label: "Dusk", slot: "early-dinner", meal: "early dinner", image: dusk },
  { mood: "night", label: "Night", slot: "dinner", meal: "dinner", image: night },
];

export function LightSwitcher() {
  const [current, setCurrent] = useState(1);
  const time = TIMES[current];
  return (
    <div className="light">
      <div className="light-frame">
        <Image key={time.mood} src={time.image} alt={`The terrace and the Nile at ${time.label.toLowerCase()}`} placeholder="blur" sizes="(max-width: 1200px) 100vw, 1200px" />
      </div>
      <div className="light-bar">
        <div role="group" aria-label="Time of day">
          {TIMES.map((t, i) => (
            <button key={t.mood} type="button" aria-pressed={i === current} onClick={() => setCurrent(i)}>{t.label}</button>
          ))}
        </div>
        <Link href={`/reserve?slot=${time.slot}`}>Reserve for {time.meal}</Link>
      </div>
    </div>
  );
}
