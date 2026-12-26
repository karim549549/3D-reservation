import type { Mood } from "@/lib/availability";

export type MoodSettings = {
  skyTop: string;
  skyHorizon: string;
  water: string;
  /** Share of city windows that are lit. */
  windows: number;
  /** Brightness of building facades. */
  facade: number;
  ambient: number;
  sun: number;
  sunColor: string;
  sunPosition: [number, number, number];
  lamps: number;
};

// The terrace faces roughly east, so morning sun comes from the river side
// and evening sun from behind the guests.
export const MOODS: Record<Mood, MoodSettings> = {
  morning: {
    skyTop: "#5b9bd0", skyHorizon: "#f4dfc0", water: "#5f8790", windows: 0, facade: 0.75,
    ambient: 1.5, sun: 2.4, sunColor: "#ffe2b8", sunPosition: [-14, 16, -26], lamps: 0,
  },
  day: {
    skyTop: "#3f86c6", skyHorizon: "#d6e4ea", water: "#4d7c88", windows: 0, facade: 0.95,
    ambient: 1.6, sun: 2.8, sunColor: "#fff3df", sunPosition: [10, 26, 14], lamps: 0,
  },
  sunset: {
    skyTop: "#35406f", skyHorizon: "#e39a82", water: "#4b4a66", windows: 0.22, facade: 0.5,
    ambient: 0.9, sun: 1.5, sunColor: "#ffc09a", sunPosition: [12, 11, 26], lamps: 0.7,
  },
  night: {
    skyTop: "#070b1c", skyHorizon: "#2c3257", water: "#0c1226", windows: 0.24, facade: 0.1,
    ambient: 0.65, sun: 0.4, sunColor: "#8fa4e0", sunPosition: [-12, 22, -14], lamps: 1.3,
  },
};
