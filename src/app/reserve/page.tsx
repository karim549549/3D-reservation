import type { Metadata } from "next";
import { BookingLoader } from "@/components/booking-loader";

export const metadata: Metadata = { title: "Reserve a table" };

export default function ReservePage() {
  return <BookingLoader />;
}
