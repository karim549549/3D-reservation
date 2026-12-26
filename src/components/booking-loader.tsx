"use client";

import dynamic from "next/dynamic";

// The app depends on WebGL, local storage and the visitor's clock.
const BookingApp = dynamic(() => import("./booking-app"), {
  ssr: false,
  loading: () => <p className="loading">Setting the tables…</p>,
});

export function BookingLoader() {
  return <BookingApp />;
}
