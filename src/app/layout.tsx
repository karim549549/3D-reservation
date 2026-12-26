import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";

const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"] });

export const metadata: Metadata = {
  title: { default: "Crimson rooftop: see the view, then reserve | Concept demo", template: "%s | Crimson rooftop concept demo" },
  description: "Unofficial concept demo: explore a Nile rooftop in 3D and see the view from every seat before you reserve.",
  robots: { index: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={archivo.variable}>
      <body>
        <p className="demo-note">Concept demo, not the official site. Bookings aren’t real.</p>
        {children}
      </body>
    </html>
  );
}
