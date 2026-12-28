# 3D Reservation

See the view from your seat before you book the table. Walk around a Nile rooftop in 3D, pick a table, and look around from that exact chair in the morning, by day, at dusk or at night.

**[Open the demo](https://3d-reservation.vercel.app)**

![The rooftop at dusk](src/stills/hero-dusk.jpg)

> **This is an unofficial concept.** It is modelled on Crimson in Zamalek, Cairo, using public details. It is not affiliated with the restaurant or made for it. Availability is simulated, the layout is approximate, and no real table is booked.

## What it does

- Shows the whole rooftop in 3D, with every table on it.
- Gives a 360° view from each seat, at four times of day.
- Uses the real sun angles for Cairo, with the river and buildings from map data.
- Lets you try the booking from start to finish. Nothing you type is sent to anyone.

## Built with

Next.js, React, TypeScript, Tailwind CSS and Three.js. The rooftop is built and rendered in Blender with Python.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Where things are

| Path | What it holds |
| --- | --- |
| `src/components/scene/` | The 3D rooftop and the seat views |
| `src/lib/` | Tables, search and simulated availability |
| `modeling/` | The Blender scripts that build the venue and the city |

## Credits

Built by [karim549549](https://github.com/karim549549) and [HassanMuhammadd](https://github.com/HassanMuhammadd). Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, ODbL.
