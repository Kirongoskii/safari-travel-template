import type { Metadata } from "next";
import { Newsreader, Manrope } from "next/font/google";
import "./globals.css";

const cormorant = Newsreader({
  subsets: ["latin"],
  variable: "--font-cormorant",
  display: "swap",
});

const jakarta = Manrope({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Mara & Rift Expeditions — Bespoke Private Kenyan Safaris & Coast Retreats",
  description:
    "Private Kenyan safaris, luxury tented camps and Indian Ocean retreats, flown from Wilson Airport, Nairobi. See prices in KSh or USD and plan your trip with us.",
  openGraph: {
    title: "Mara & Rift Expeditions — Kenya",
    description: "Bespoke private safaris across the Maasai Mara, Amboseli, Laikipia, Samburu and Diani.",
    type: "website",
    locale: "en_KE",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={cormorant.variable + " " + jakarta.variable}>
      <body className="min-h-screen bg-[#F6F3EA] text-[#2B3324] antialiased">{children}</body>
    </html>
  );
}
