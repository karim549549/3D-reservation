import Image from "next/image";
import Link from "next/link";
import { LightSwitcher } from "@/components/light-switcher";
import { SearchForm } from "@/components/search-form";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { SLOTS } from "@/lib/availability";
import { ADDRESS, MAP_LINK, PHONE } from "@/lib/restaurant";
import { AREAS, TABLES, ZONES, type ZoneId } from "@/lib/venue";
import bar from "@/stills/bar.jpg";
import garden from "@/stills/garden.jpg";
import hero from "@/stills/hero-dusk.jpg";
import lounge from "@/stills/lounge.jpg";
import terrace from "@/stills/terrace.jpg";

const PHOTOS = { terrace, garden, bar, lounge };

export default function Home() {
  return (
    <>
      <div className="hero">
        <Image src={hero} alt="" fill preload placeholder="blur" sizes="100vw" />
        <SiteHeader />
        <main className="hero-copy">
          <h1>See the view before you sit down</h1>
          <p>A rooftop on the Nile in Zamalek. Walk through it in 3D, look out from any chair, and reserve the one you like.</p>
          <SearchForm />
        </main>
      </div>

      <section id="areas" className="section">
        <h2>Four places to sit</h2>
        <div className="areas">
          {(Object.keys(ZONES) as ZoneId[]).map((zone) => {
            const tables = TABLES.filter((t) => t.zone === zone);
            return (
              <Link key={zone} href={`/reserve?area=${zone}`} className="area">
                <Image src={PHOTOS[zone]} alt="" placeholder="blur" sizes="(max-width: 860px) 100vw, 580px" />
                <h3>{ZONES[zone]}</h3>
                <p>{AREAS[zone]}</p>
                <span>{tables.length} tables, up to {tables[0].capacity} guests each</span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="section">
        <h2>The same terrace, from breakfast to midnight</h2>
        <LightSwitcher />
      </section>

      <section id="visit" className="section visit">
        <div>
          <h2>Visit</h2>
          <p>{ADDRESS}</p>
          <p><a href={MAP_LINK}>Open in Maps</a></p>
          <p>Restaurant: <a href={PHONE.href}>{PHONE.label}</a></p>
        </div>
        <table>
          <caption>Sittings</caption>
          <tbody>
            {SLOTS.map((s) => <tr key={s.id}><th scope="row">{s.label}</th><td>{s.hours}</td></tr>)}
          </tbody>
        </table>
      </section>
      <SiteFooter />
    </>
  );
}
