import Link from "next/link";
import { ADDRESS, OFFICIAL_SITE, PHONE } from "@/lib/restaurant";

export function SiteHeader() {
  return (
    <header className="site-header">
      <Link href="/" className="wordmark">Crimson</Link>
      <nav aria-label="Main">
        <Link href="/#areas">The rooftop</Link>
        <Link href="/#visit">Visit</Link>
        <Link href="/reservations">Your reservations</Link>
        <Link href="/reserve" className="button">Reserve</Link>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <p>
        This is an unofficial concept demo, not affiliated with Crimson. The layout is approximate, all images are
        computer renders, and no real bookings are made. To book for real, use <a href={OFFICIAL_SITE}>the restaurant’s own site</a> or
        call <a href={PHONE.href}>{PHONE.label}</a>.
      </p>
      <p>{ADDRESS}. Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors.</p>
    </footer>
  );
}
