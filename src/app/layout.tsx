import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono-code",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Mara & Rift Expeditions — Bespoke Private Kenyan Safaris & Coast Retreats",
  description:
    "Private Kenyan safaris, luxury tented camps and Indian Ocean retreats, flown from Wilson Airport, Nairobi. Explore the 3D safari circuit, build a dual-currency quote and plan with our AI Safari Planner.",
  openGraph: {
    title: "Mara & Rift Expeditions — Kenya",
    description: "Bespoke private safaris across the Maasai Mara, Amboseli, Laikipia, Samburu and Diani.",
    type: "website",
    locale: "en_KE",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={cormorant.variable + " " + jakarta.variable + " " + jetbrains.variable}>
      <body className="min-h-screen bg-[#F7F2E8] text-[#16120E] antialiased">{children}</body>
    </html>
  );
}
