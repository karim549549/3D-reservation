import type { Metadata } from "next";
import { ReservationList } from "@/components/reservation-list";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";

export const metadata: Metadata = { title: "Your reservations" };

export default function ReservationsPage() {
  return (
    <div className="page">
      <SiteHeader />
      <main className="section">
        <h1>Your reservations</h1>
        <ReservationList />
      </main>
      <SiteFooter />
    </div>
  );
}
