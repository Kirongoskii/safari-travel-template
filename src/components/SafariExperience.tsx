"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Compass,
  Menu,
  Minus,
  Plane,
  Plus,
  X,
} from "lucide-react";
import EditorialReveal from "@/components/EditorialReveal";
import AiConcierge from "@/components/AiConcierge";
import {
  ACCOMMODATION_TIERS,
  BRAND,
  CIRCUITS,
  DESTINATIONS,
  TRAVELER_TIERS,
  computeQuote,
  formatKsh,
  formatUsd,
  getCircuit,
  whatsappLink,
  type AccommodationTier,
  type Circuit,
  type DestinationId,
  type TravelerTier,
} from "@/data/circuits";
import type { PlannerAction, PlannerPrefill } from "@/app/api/concierge/route";

const KenyaSafariMap3D = dynamic(() => import("@/components/KenyaSafariMap3D"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center font-mono text-[10px] uppercase tracking-[0.3em] text-[#C59B5F] animate-soft-pulse">
      Plotting circuit…
    </div>
  ),
});

interface QuoteState {
  circuitId: string;
  tier: TravelerTier;
  guests: number;
  nights: number;
  accommodation: AccommodationTier;
  includeFlights: boolean;
}

interface BookingPrefill extends QuoteState {
  estimatedKsh: number;
  estimatedUsd: number;
}

const NAV = [
  { href: "#circuits", label: "Circuits" },
  { href: "#map", label: "3D Circuit" },
  { href: "#quote", label: "Quote" },
  { href: "#coast", label: "Bush to Beach" },
  { href: "#book", label: "Book" },
];

function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <a href="#top" className="group flex items-center gap-3">
      <span className={"relative flex h-9 w-9 items-center justify-center rounded-full border " + (dark ? "border-[#16120E]/30" : "border-[#C59B5F]/60")}>
        <Compass className="h-4 w-4 text-[#C59B5F] transition-transform duration-700 group-hover:rotate-45" />
      </span>
      <span className="leading-none">
        <span className={"block font-serif text-[22px] tracking-wide " + (dark ? "text-[#16120E]" : "text-[#F7F2E8]")}>
          Mara <span className="italic text-[#C59B5F]">&amp;</span> Rift
        </span>
        <span className={"mt-1 block font-mono text-[8px] uppercase tracking-[0.34em] " + (dark ? "text-[#6B5E50]" : "text-[#F7F2E8]/60")}>Expeditions · Kenya</span>
      </span>
    </a>
  );
}

export default function SafariExperience() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [plannerOpen, setPlannerOpen] = useState(false);
  const [priceMode, setPriceMode] = useState<"resident" | "international">("international");
  const [drawerCircuit, setDrawerCircuit] = useState<Circuit | null>(null);
  const [mapDest, setMapDest] = useState<DestinationId>("mara");
  const [quote, setQuote] = useState<QuoteState>({
    circuitId: "mara-migration",
    tier: "International USD",
    guests: 2,
    nights: 3,
    accommodation: "Boutique Tented",
    includeFlights: true,
  });
  const [quick, setQuick] = useState({ circuitId: "mara-migration", guests: 2, tier: "International USD" as TravelerTier, nights: 3 });
  const [bookingPrefill, setBookingPrefill] = useState<BookingPrefill | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = drawerCircuit || menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawerCircuit, menuOpen]);

  const quoteResult = useMemo(() => computeQuote(quote), [quote]);

  useEffect(() => {
    if (!drawerCircuit) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerCircuit(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerCircuit]);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const applyPrefill = useCallback((p: Partial<QuoteState>) => {
    setQuote((q) => {
      const next = { ...q, ...p };
      if (p.circuitId && p.nights === undefined) next.nights = getCircuit(p.circuitId).defaultNights;
      return next;
    });
  }, []);

  const handleMapSelect = useCallback(
    (id: DestinationId) => {
      setMapDest(id);
      const dest = DESTINATIONS.find((d) => d.id === id);
      if (dest && id !== "nairobi") applyPrefill({ circuitId: dest.circuitId });
    },
    [applyPrefill]
  );

  const selectCircuitEverywhere = (circuitId: string) => {
    const c = getCircuit(circuitId);
    applyPrefill({ circuitId });
    setMapDest(c.primaryDestination);
  };

  const requestBooking = (state: QuoteState) => {
    const r = computeQuote(state);
    setBookingPrefill({ ...state, estimatedKsh: r.totalKsh, estimatedUsd: r.totalUsd });
    setDrawerCircuit(null);
    setTimeout(() => scrollTo("book"), 60);
  };

  const handlePlannerAction = (a: PlannerAction) => {
    setPlannerOpen(false);
    if (a.type === "prefill_quote" && a.prefill) {
      const p: PlannerPrefill = a.prefill;
      applyPrefill({
        circuitId: p.circuitId,
        ...(p.tier ? { tier: p.tier } : {}),
        ...(p.guests ? { guests: p.guests } : {}),
        ...(p.nights ? { nights: p.nights } : {}),
      });
      setMapDest(getCircuit(p.circuitId).primaryDestination);
      setTimeout(() => scrollTo("quote"), 200);
    } else if (a.type === "focus_map") {
      if (a.destinationId) setMapDest(a.destinationId as DestinationId);
      setTimeout(() => scrollTo("map"), 200);
    } else if (a.type === "open_booking") {
      requestBooking({ ...quote, circuitId: a.circuitId ?? quote.circuitId });
    } else if (a.type === "open_circuit" && a.circuitId) {
      setDrawerCircuit(getCircuit(a.circuitId));
    }
  };

  const buildFromQuick = () => {
    applyPrefill({ circuitId: quick.circuitId, guests: quick.guests, tier: quick.tier, nights: quick.nights });
    setMapDest(getCircuit(quick.circuitId).primaryDestination);
    scrollTo("quote");
  };

  const activeDest = DESTINATIONS.find((d) => d.id === mapDest) ?? DESTINATIONS[1];

  return (
    <div id="top" className="relative">
      {/* ============ NAV ============ */}
      <header
        className={
          "fixed inset-x-0 top-0 z-50 transition-all duration-500 " +
          (scrolled ? "border-b border-[#F7F2E8]/10 bg-[#16120E]/92 backdrop-blur-md" : "bg-gradient-to-b from-[#16120E]/70 to-transparent")
        }
      >
        <div className="mx-auto flex h-[68px] max-w-[1440px] items-center justify-between px-5 md:h-[76px] md:px-10">
          <Logo />
          <nav className="hidden items-center gap-6 lg:flex">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} className="group relative whitespace-nowrap font-mono text-[10.5px] uppercase tracking-[0.2em] text-[#F7F2E8]/80 transition-colors hover:text-[#C59B5F]">
                {n.label}
                <span className="absolute -bottom-1.5 left-0 h-px w-full origin-left scale-x-0 bg-[#C59B5F] transition-transform duration-500 group-hover:scale-x-100" />
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2 md:gap-3">
            <button
              type="button"
              onClick={() => setPlannerOpen(true)}
              className="inline-flex items-center gap-2 whitespace-nowrap border border-[#C59B5F]/60 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#F7F2E8] transition-colors hover:bg-[#C59B5F] hover:text-[#16120E] md:px-4"
            >
              <Compass className="h-3.5 w-3.5 text-[#C59B5F] group-hover:text-[#16120E]" />
              <span className="hidden sm:inline">AI Safari Planner</span>
              <span className="sm:hidden">Planner</span>
            </button>
            <a
              href="#book"
              className="hidden whitespace-nowrap bg-[#C59B5F] px-4 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#16120E] transition-colors hover:bg-[#DDBB86] md:inline-flex"
            >
              Plan a Safari
            </a>
            <Link href="/admin" className="hidden font-mono text-[10px] uppercase tracking-[0.18em] text-[#F7F2E8]/55 hover:text-[#C59B5F] xl:inline">
              Ops Desk
            </Link>
            <button type="button" aria-label="Open menu" onClick={() => setMenuOpen(true)} className="p-2 text-[#F7F2E8] lg:hidden">
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile menu */}
      <div className={"fixed inset-0 z-[60] bg-[#16120E] text-[#F7F2E8] transition-opacity duration-500 lg:hidden " + (menuOpen ? "opacity-100" : "pointer-events-none opacity-0")}>
        <div className="flex h-[68px] items-center justify-between px-5">
          <Logo />
          <button type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)} className="p-2">
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="mt-8 flex flex-col px-6">
          {NAV.map((n, i) => (
            <a key={n.href} href={n.href} onClick={() => setMenuOpen(false)} className="flex items-baseline justify-between border-b border-[#F7F2E8]/12 py-5">
              <span className="font-serif text-4xl">{n.label}</span>
              <span className="font-mono text-[10px] tracking-[0.25em] text-[#C59B5F]">0{i + 1}</span>
            </a>
          ))}
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              setPlannerOpen(true);
            }}
            className="mt-8 inline-flex items-center justify-center gap-2 border border-[#C59B5F] py-3.5 font-mono text-[11px] uppercase tracking-[0.2em] text-[#C59B5F]"
          >
            <Compass className="h-4 w-4" /> AI Safari Planner
          </button>
          <Link href="/admin" onClick={() => setMenuOpen(false)} className="mt-4 text-center font-mono text-[10px] uppercase tracking-[0.22em] text-[#F7F2E8]/60">
            Expeditions Ops Desk
          </Link>
        </nav>
      </div>

      {/* ============ HERO ============ */}
      <section className="grain relative flex min-h-[100svh] flex-col overflow-hidden bg-[#16120E] text-[#F7F2E8]">
        <div className="absolute inset-0">
          <img src="/images/hero-mara.webp" alt="Luxury canvas safari suite deck overlooking the Maasai Mara at sunset" className="animate-hero-kenburns h-full w-full object-cover object-[60%_50%]" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#16120E]/88 via-[#16120E]/45 to-[#16120E]/10" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#16120E] via-[#16120E]/10 to-[#16120E]/45" />
        </div>

        {/* Side rail */}
        <div className="pointer-events-none absolute right-6 top-1/2 hidden -translate-y-1/2 flex-col items-center gap-4 xl:flex">
          <span className="font-mono text-[9px] uppercase tracking-[0.35em] text-[#F7F2E8]/70 [writing-mode:vertical-rl]">01°24′S 35°01′E · Maasai Mara</span>
          <span className="relative block h-24 w-px overflow-hidden bg-[#F7F2E8]/20 scroll-cue" />
        </div>

        <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-end px-5 pb-6 pt-[96px] md:px-10 md:pb-8 md:pt-[110px] short:pt-[88px] short:pb-5">
          <div className="max-w-[860px]">
            <div className="animate-editorial flex items-center gap-4">
              <span className="animate-draw h-px w-12 bg-[#C59B5F] md:w-16" />
              <span className="font-mono text-[9.5px] uppercase tracking-[0.3em] text-[#DDBB86] md:text-[10.5px]"><span className="sm:hidden">Private Safaris · Kenya</span><span className="hidden sm:inline">Private Safaris · Tented Camps · Indian Ocean</span></span>
            </div>
            <h1 className="animate-editorial-delay-1 mt-4 font-serif text-[clamp(3rem,8.6vw,8.2rem)] short:text-[clamp(2.6rem,11svh,5.6rem)] font-medium leading-[0.86] tracking-[-0.02em] md:mt-5">
              Kenya,
              <br />
              <span className="italic text-[#E9D3AC]">unhurried</span> <span className="outline-text">&amp; wild.</span>
            </h1>
            <p className="animate-editorial-delay-2 mt-4 short:mt-3 max-w-[520px] text-[13.5px] leading-relaxed text-[#F7F2E8]/80 md:mt-6 md:text-[15.5px]">
              Bespoke private expeditions from the Mara&apos;s migration plains to Diani&apos;s reef — flown from Wilson Airport, guided by people who grew up on this land.
            </p>
            <div className="animate-editorial-delay-3 mt-5 short:mt-3 flex flex-wrap items-center gap-3 md:mt-7">
              <a href="#circuits" className="group inline-flex items-center gap-3 bg-[#C59B5F] px-5 py-3 font-mono text-[10.5px] uppercase tracking-[0.2em] text-[#16120E] transition-colors hover:bg-[#DDBB86] md:px-6 md:py-3.5">
                Explore Circuits
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-500 group-hover:translate-x-1" />
              </a>
              <a href="#map" className="inline-flex items-center gap-3 border border-[#F7F2E8]/35 px-5 py-3 font-mono text-[10.5px] uppercase tracking-[0.2em] text-[#F7F2E8] transition-colors hover:border-[#C59B5F] hover:text-[#C59B5F] md:px-6 md:py-3.5">
                Fly the 3D Circuit
              </a>
            </div>
          </div>

          {/* Expedition Quick-Start Bar */}
          <div className="animate-editorial-delay-3 mt-6 border border-[#F7F2E8]/15 bg-[#16120E]/78 backdrop-blur-md md:mt-9 short:mt-4">
            <div className="grid grid-cols-2 md:grid-cols-[1.5fr_0.8fr_1.3fr_0.9fr_auto]">
              <label className="relative col-span-2 border-b border-[#F7F2E8]/12 px-4 py-2.5 md:col-span-1 md:border-b-0 md:border-r md:py-3.5">
                <span className="block font-mono text-[8.5px] uppercase tracking-[0.26em] text-[#C59B5F]">Circuit</span>
                <select
                  value={quick.circuitId}
                  onChange={(e) => {
                    const c = getCircuit(e.target.value);
                    setQuick((q) => ({ ...q, circuitId: c.id, nights: c.defaultNights }));
                  }}
                  className="mt-1 w-full appearance-none truncate bg-transparent pr-6 font-serif text-[17px] text-[#F7F2E8] outline-none md:text-[19px]"
                >
                  {CIRCUITS.map((c) => (
                    <option key={c.id} value={c.id} className="bg-[#16120E]">
                      {c.shortName}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#C59B5F]" />
              </label>
              <div className="border-b border-r border-[#F7F2E8]/12 px-4 py-2.5 md:border-b-0 md:py-3.5">
                <span className="block font-mono text-[8.5px] uppercase tracking-[0.26em] text-[#C59B5F]">Guests</span>
                <div className="mt-1 flex items-center gap-3">
                  <button type="button" aria-label="Fewer guests" onClick={() => setQuick((q) => ({ ...q, guests: Math.max(1, q.guests - 1) }))} className="text-[#F7F2E8]/70 hover:text-[#C59B5F]">
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="font-serif text-[19px] tabular-nums">{quick.guests}</span>
                  <button type="button" aria-label="More guests" onClick={() => setQuick((q) => ({ ...q, guests: Math.min(16, q.guests + 1) }))} className="text-[#F7F2E8]/70 hover:text-[#C59B5F]">
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <label className="relative border-b border-[#F7F2E8]/12 px-4 py-2.5 md:border-b-0 md:border-r md:py-3.5">
                <span className="block font-mono text-[8.5px] uppercase tracking-[0.26em] text-[#C59B5F]">Traveller</span>
                <select value={quick.tier} onChange={(e) => setQuick((q) => ({ ...q, tier: e.target.value as TravelerTier }))} className="mt-1 w-full appearance-none bg-transparent pr-5 font-serif text-[17px] text-[#F7F2E8] outline-none md:text-[19px]">
                  {TRAVELER_TIERS.map((t) => (
                    <option key={t} value={t} className="bg-[#16120E]">
                      {t === "Kenya Resident KSh" ? "Kenya Resident" : t === "East African Resident" ? "East African Res." : "Non-Resident"}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#C59B5F]" />
              </label>
              <div className="col-span-2 border-b border-[#F7F2E8]/12 px-4 py-2.5 md:col-span-1 md:border-b-0 md:border-r md:py-3.5">
                <span className="block font-mono text-[8.5px] uppercase tracking-[0.26em] text-[#C59B5F]">Nights</span>
                <div className="mt-1 flex items-center gap-3">
                  <button type="button" aria-label="Fewer nights" onClick={() => setQuick((q) => ({ ...q, nights: Math.max(3, q.nights - 1) }))} className="text-[#F7F2E8]/70 hover:text-[#C59B5F]">
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="font-serif text-[19px] tabular-nums">{quick.nights}</span>
                  <button type="button" aria-label="More nights" onClick={() => setQuick((q) => ({ ...q, nights: Math.min(10, q.nights + 1) }))} className="text-[#F7F2E8]/70 hover:text-[#C59B5F]">
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <button type="button" onClick={buildFromQuick} className="group col-span-2 flex items-center justify-center gap-3 bg-[#A44A2D] px-6 py-3.5 font-mono text-[10.5px] uppercase tracking-[0.22em] text-[#F7F2E8] transition-colors hover:bg-[#8C3D24] md:col-span-1 md:py-0">
                Build Quote
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-500 group-hover:translate-x-1" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ============ MARQUEE ============ */}
      <div className="overflow-hidden border-y border-[#C59B5F]/30 bg-[#16120E] py-4 text-[#F7F2E8]">
        <div className="animate-marquee">
          {[0, 1].map((k) => (
            <div key={k} className="flex shrink-0 items-center">
              {["Maasai Mara", "Amboseli", "Ol Pejeta", "Laikipia", "Samburu", "Tsavo", "Diani Coast", "Wilson Airport"].map((w) => (
                <span key={w + k} className="flex items-center">
                  <span className="px-6 font-serif text-2xl italic text-[#E9D3AC] md:text-3xl">{w}</span>
                  <span className="h-1.5 w-1.5 rotate-45 bg-[#A44A2D]" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ============ INTRO ============ */}
      <section className="bg-[#F7F2E8] px-5 py-20 md:px-10 md:py-32">
        <div className="mx-auto grid max-w-[1440px] gap-12 lg:grid-cols-12 lg:gap-8">
          <EditorialReveal className="lg:col-span-7">
            <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#A44A2D]">The Mara &amp; Rift Way</p>
            <h2 className="mt-5 font-serif text-[clamp(2.6rem,5.6vw,5.6rem)] leading-[0.95] tracking-[-0.015em]">
              Fewer vehicles. <span className="italic">Longer silences.</span> A Kenya designed entirely around you.
            </h2>
            <div className="mt-10 grid gap-8 border-t border-[#16120E]/14 pt-8 sm:grid-cols-3">
              {[
                ["18", "Years guiding", "Private guides certified by the Kenya Professional Safari Guides Association."],
                ["06", "Landscapes", "From the Mara escarpment to the Lamu-blue waters of Diani."],
                ["1:6", "Guide ratio", "Private vehicles, private pilots and camps of no more than twelve tents."],
              ].map(([n, l, d]) => (
                <div key={l}>
                  <p className="font-serif text-5xl text-[#A44A2D]">{n}</p>
                  <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.22em]">{l}</p>
                  <p className="mt-2 text-[13px] leading-relaxed text-[#6B5E50]">{d}</p>
                </div>
              ))}
            </div>
          </EditorialReveal>
          <EditorialReveal delayMs={150} className="relative lg:col-span-5">
            <div className="relative ml-auto aspect-[4/5] w-[88%] overflow-hidden">
              <img src="/images/wildlife-amboseli.webp" alt="Elephants crossing Amboseli beneath Mount Kilimanjaro" className="animate-drift h-full w-full object-cover" />
            </div>
            <div className="absolute -bottom-8 left-0 w-[52%] border border-[#16120E]/12 bg-[#F7F2E8] p-2 shadow-[0_30px_60px_-30px_rgba(22,18,14,0.45)]">
              <img src="/images/camp-dining.webp" alt="Lantern-lit bush dinner under an acacia tree" className="aspect-[4/3] w-full object-cover" />
              <p className="px-1 pb-1 pt-2 font-mono text-[9px] uppercase tracking-[0.22em] text-[#6B5E50]">Bush dinner · Mara North</p>
            </div>
            <p className="absolute -right-1 top-6 hidden font-mono text-[9px] uppercase tracking-[0.3em] text-[#6B5E50] [writing-mode:vertical-rl] lg:block">02°39′S 37°15′E · Amboseli</p>
          </EditorialReveal>
        </div>
      </section>

      {/* ============ CIRCUITS ============ */}
      <section id="circuits" className="scroll-mt-16 bg-[#EFE7D8] px-5 py-20 md:px-10 md:py-28">
        <div className="mx-auto max-w-[1440px]">
          <EditorialReveal className="flex flex-col gap-8 border-b border-[#16120E]/14 pb-8 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#A44A2D]">Curated Circuits &amp; Luxury Lodges</p>
              <h2 className="mt-4 font-serif text-[clamp(2.6rem,6vw,6rem)] leading-[0.92] tracking-[-0.015em]">
                Four signature <span className="italic">journeys</span>
              </h2>
            </div>
            <div className="inline-flex self-start border border-[#16120E]/20 p-1 md:self-auto">
              {(["resident", "international"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPriceMode(m)}
                  className={"px-4 py-2 font-mono text-[10px] uppercase tracking-[0.18em] transition-colors " + (priceMode === m ? "bg-[#16120E] text-[#C59B5F]" : "text-[#16120E]/70 hover:text-[#16120E]")}
                >
                  {m === "resident" ? "Resident · KSh" : "International · USD"}
                </button>
              ))}
            </div>
          </EditorialReveal>

          <div className="mt-10 grid gap-5 md:grid-cols-2 lg:gap-6">
            {CIRCUITS.map((c, i) => (
              <EditorialReveal key={c.id} delayMs={i * 90}>
                <article className="group relative flex h-full flex-col overflow-hidden bg-[#16120E] text-[#F7F2E8]">
                  <div className="relative aspect-[16/10] overflow-hidden">
                    <img src={c.image} alt={c.name} className="h-full w-full object-cover transition-transform duration-[1800ms] ease-out group-hover:scale-[1.07]" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#16120E] via-[#16120E]/10 to-transparent" />
                    <span className="absolute left-5 top-4 font-serif text-6xl italic leading-none text-[#F7F2E8]/90 md:text-7xl">{c.index}</span>
                    <span className="absolute right-5 top-5 border border-[#C59B5F]/60 bg-[#16120E]/60 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.2em] text-[#DDBB86] backdrop-blur-sm">
                      Best {c.season}
                    </span>
                    <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-4">
                      <h3 className="font-serif text-[28px] leading-[1] md:text-[36px]">{c.name}</h3>
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col px-5 pb-5 pt-4 md:px-6 md:pb-6">
                    <p className="text-[13.5px] leading-relaxed text-[#F7F2E8]/72">{c.tagline}</p>
                    <ul className="mt-4 grid gap-1.5 border-t border-[#F7F2E8]/12 pt-4 sm:grid-cols-1">
                      {c.highlights.map((h) => (
                        <li key={h} className="flex items-center gap-2.5 text-[12.5px] text-[#F7F2E8]/80">
                          <span className="h-1 w-1 rotate-45 bg-[#C59B5F]" />
                          {h}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-t border-[#F7F2E8]/12 pt-4">
                      <div>
                        <p className="font-mono text-[9px] uppercase tracking-[0.22em] text-[#F7F2E8]/55">From · per person sharing</p>
                        <p className="mt-1 font-mono text-[20px] tabular-nums text-[#DDBB86] transition-all duration-500">
                          {priceMode === "resident" ? formatKsh(c.residentKsh) : formatUsd(c.intlUsd)}
                        </p>
                        <p className="font-mono text-[10px] tabular-nums text-[#F7F2E8]/45">
                          {priceMode === "resident" ? "≈ " + formatUsd(c.residentKsh / 129.5) : "≈ " + formatKsh(c.intlUsd * 129.5)} · {c.days} days / {c.defaultNights} nights
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => setDrawerCircuit(c)} className="border border-[#F7F2E8]/30 px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.18em] transition-colors hover:border-[#C59B5F] hover:text-[#C59B5F]">
                          Day by Day
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            selectCircuitEverywhere(c.id);
                            applyPrefill({ circuitId: c.id, tier: priceMode === "resident" ? "Kenya Resident KSh" : "International USD" });
                            scrollTo("quote");
                          }}
                          className="inline-flex items-center gap-2 bg-[#C59B5F] px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.18em] text-[#16120E] transition-colors hover:bg-[#DDBB86]"
                        >
                          Quote <ArrowUpRight className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              </EditorialReveal>
            ))}
          </div>
        </div>
      </section>

      {/* ============ 3D MAP ============ */}
      <section id="map" className="lantern-bg relative scroll-mt-16 overflow-hidden bg-[#16120E] px-5 py-20 text-[#F7F2E8] md:px-10 md:py-28">
        <div className="mx-auto max-w-[1440px]">
          <EditorialReveal className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#C59B5F]">Interactive 3D Relief · Bush-Flight Circuit</p>
              <h2 className="mt-4 font-serif text-[clamp(2.6rem,6vw,6rem)] leading-[0.92] tracking-[-0.015em]">
                Trace the <span className="italic text-[#E9D3AC]">flight lines</span>
              </h2>
            </div>
            <p className="max-w-[380px] text-[13.5px] leading-relaxed text-[#F7F2E8]/65">
              Drag to orbit the sculpted relief of Kenya. Select a destination to follow its bush-flight arc from Wilson Airport — your choice syncs straight into the quote builder.
            </p>
          </EditorialReveal>

          <div className="mt-10 grid gap-0 border border-[#F7F2E8]/12 lg:grid-cols-12">
            <div className="relative h-[400px] border-b border-[#F7F2E8]/12 sm:h-[460px] lg:col-span-8 lg:h-[600px] short:lg:h-[440px] lg:border-b-0 lg:border-r">
              <KenyaSafariMap3D selected={mapDest} onSelect={handleMapSelect} />
              <div className="pointer-events-none absolute left-4 top-4 font-mono text-[9px] uppercase tracking-[0.25em] text-[#C59B5F]/80">
                MRE · Relief No. 04 · Scale 1:2 500 000
              </div>
              <div className="pointer-events-none absolute bottom-4 left-4 font-mono text-[9px] uppercase tracking-[0.25em] text-[#F7F2E8]/45">Drag to orbit · Tap a marker</div>
            </div>
            <div className="flex flex-col lg:col-span-4">
              <div className="grid grid-cols-2 border-b border-[#F7F2E8]/12 sm:grid-cols-3 lg:grid-cols-2">
                {DESTINATIONS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => handleMapSelect(d.id)}
                    className={
                      "border-b border-r border-[#F7F2E8]/10 px-4 py-3 text-left transition-colors " +
                      (mapDest === d.id ? "bg-[#C59B5F] text-[#16120E]" : "text-[#F7F2E8]/80 hover:bg-[#F7F2E8]/5")
                    }
                  >
                    <span className="block font-serif text-[17px] leading-tight">{d.id === "nairobi" ? "Wilson Hub" : d.name}</span>
                    <span className={"mt-0.5 block font-mono text-[8.5px] tracking-[0.16em] " + (mapDest === d.id ? "text-[#16120E]/70" : "text-[#C59B5F]/80")}>{d.coord}</span>
                  </button>
                ))}
              </div>
              <div key={activeDest.id} className="animate-editorial flex flex-1 flex-col p-6">
                <p className="font-mono text-[9.5px] uppercase tracking-[0.26em] text-[#C59B5F]">{activeDest.coord}</p>
                <h3 className="mt-2 font-serif text-[40px] leading-[0.95]">{activeDest.name}</h3>
                <p className="mt-3 text-[13.5px] leading-relaxed text-[#F7F2E8]/70">{activeDest.note}</p>
                <dl className="mt-6 divide-y divide-[#F7F2E8]/10 border-y border-[#F7F2E8]/10">
                  {[
                    ["Flight from Wilson", activeDest.flight],
                    ["Best season", activeDest.season],
                    ["Signature stay", activeDest.lodge],
                    ["Circuit", getCircuit(activeDest.circuitId).name],
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-baseline justify-between gap-4 py-2.5">
                      <dt className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-[#F7F2E8]/50">{k}</dt>
                      <dd className="text-right font-mono text-[12px] tabular-nums text-[#E9D3AC]">{v}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-auto flex flex-wrap gap-2 pt-6">
                  <button
                    type="button"
                    onClick={() => {
                      applyPrefill({ circuitId: activeDest.circuitId });
                      scrollTo("quote");
                    }}
                    className="inline-flex items-center gap-2 bg-[#C59B5F] px-4 py-3 font-mono text-[10px] uppercase tracking-[0.18em] text-[#16120E] hover:bg-[#DDBB86]"
                  >
                    Quote this circuit <ArrowRight className="h-3 w-3" />
                  </button>
                  <button type="button" onClick={() => setDrawerCircuit(getCircuit(activeDest.circuitId))} className="border border-[#F7F2E8]/30 px-4 py-3 font-mono text-[10px] uppercase tracking-[0.18em] hover:border-[#C59B5F]">
                    Itinerary
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ QUOTE BUILDER ============ */}
      <section id="quote" className="scroll-mt-16 bg-[#F7F2E8] px-5 py-20 md:px-10 md:py-28">
        <div className="mx-auto max-w-[1440px]">
          <EditorialReveal className="grid gap-6 border-b border-[#16120E]/14 pb-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#A44A2D]">Dual-Currency Safari Quote Builder</p>
              <h2 className="mt-4 font-serif text-[clamp(2.6rem,6vw,6rem)] leading-[0.92] tracking-[-0.015em]">
                Price your <span className="italic">expedition</span>, live.
              </h2>
            </div>
            <p className="self-end text-[13.5px] leading-relaxed text-[#6B5E50] lg:col-span-4">
              Resident, East African and international tariffs, park fees and Wilson bush flights — itemised instantly in KSh and USD. Indicative rates, confirmed by your expedition designer.
            </p>
          </EditorialReveal>

          <div className="mt-10 grid gap-6 lg:grid-cols-12">
            <EditorialReveal className="lg:col-span-7">
              <div className="space-y-8">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#6B5E50]">01 · Circuit</p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {CIRCUITS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => selectCircuitEverywhere(c.id)}
                        className={
                          "flex items-center justify-between border px-4 py-3.5 text-left transition-colors " +
                          (quote.circuitId === c.id ? "border-[#16120E] bg-[#16120E] text-[#F7F2E8]" : "border-[#16120E]/18 hover:border-[#C59B5F]")
                        }
                      >
                        <span>
                          <span className={"font-mono text-[9px] tracking-[0.2em] " + (quote.circuitId === c.id ? "text-[#C59B5F]" : "text-[#A44A2D]")}>{c.index}</span>
                          <span className="block font-serif text-[20px] leading-tight">{c.shortName}</span>
                        </span>
                        {quote.circuitId === c.id && <Check className="h-4 w-4 text-[#C59B5F]" />}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#6B5E50]">02 · Traveller tier</p>
                  <div className="mt-3 grid grid-cols-3 border border-[#16120E]/18">
                    {TRAVELER_TIERS.map((t, i) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => applyPrefill({ tier: t })}
                        className={
                          "px-2 py-3 text-center transition-colors " + (i < 2 ? "border-r border-[#16120E]/18 " : "") +
                          (quote.tier === t ? "bg-[#A44A2D] text-[#F7F2E8]" : "hover:bg-[#EFE7D8]")
                        }
                      >
                        <span className="block font-serif text-[15px] leading-tight sm:text-[18px]">{t === "Kenya Resident KSh" ? "Kenya Resident" : t === "East African Resident" ? "East African" : "International"}</span>
                        <span className="mt-0.5 block font-mono text-[8.5px] uppercase tracking-[0.18em] opacity-70">{t === "International USD" ? "USD" : t === "East African Resident" ? "USD · EAC" : "KSh"}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-8 sm:grid-cols-2">
                  <div>
                    <div className="flex items-baseline justify-between">
                      <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#6B5E50]">03 · Guests</p>
                      <p className="font-serif text-3xl tabular-nums">{quote.guests}</p>
                    </div>
                    <input type="range" min={1} max={16} value={quote.guests} onChange={(e) => applyPrefill({ guests: Number(e.target.value) })} className="safari-range mt-4 w-full" aria-label="Guests" />
                  </div>
                  <div>
                    <div className="flex items-baseline justify-between">
                      <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#6B5E50]">04 · Nights</p>
                      <p className="font-serif text-3xl tabular-nums">{quote.nights}</p>
                    </div>
                    <input type="range" min={3} max={10} value={quote.nights} onChange={(e) => applyPrefill({ nights: Number(e.target.value) })} className="safari-range mt-4 w-full" aria-label="Nights" />
                  </div>
                </div>

                <div className="grid gap-8 sm:grid-cols-2">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#6B5E50]">05 · Accommodation</p>
                    <div className="mt-3 grid gap-2">
                      {ACCOMMODATION_TIERS.map((a) => (
                        <button
                          key={a}
                          type="button"
                          onClick={() => applyPrefill({ accommodation: a })}
                          className={"flex items-center justify-between border px-4 py-3 text-left text-[13.5px] transition-colors " + (quote.accommodation === a ? "border-[#16120E] bg-[#16120E] text-[#C59B5F]" : "border-[#16120E]/18 hover:border-[#C59B5F]")}
                        >
                          {a}
                          <span className="font-mono text-[9.5px] tracking-[0.16em] opacity-70">{a === "Boutique Tented" ? "CANVAS & STONE" : "+42%"}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#6B5E50]">06 · Wilson bush flights</p>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={quote.includeFlights}
                      onClick={() => applyPrefill({ includeFlights: !quote.includeFlights })}
                      className={"mt-3 flex w-full items-center justify-between border px-4 py-3 text-left transition-colors " + (quote.includeFlights ? "border-[#16120E] bg-[#16120E] text-[#F7F2E8]" : "border-[#16120E]/18")}
                    >
                      <span className="flex items-center gap-3 text-[13.5px]">
                        <Plane className={"h-4 w-4 " + (quote.includeFlights ? "text-[#C59B5F]" : "text-[#6B5E50]")} />
                        Include scheduled bush flights
                      </span>
                      <span className={"relative h-5 w-9 rounded-full transition-colors " + (quote.includeFlights ? "bg-[#C59B5F]" : "bg-[#16120E]/20")}>
                        <span className={"absolute top-0.5 h-4 w-4 rounded-full bg-[#F7F2E8] transition-all duration-300 " + (quote.includeFlights ? "left-[18px]" : "left-0.5")} />
                      </span>
                    </button>
                    <p className="mt-2 text-[12px] text-[#6B5E50]">Road transfers by private 4×4 Land Cruiser are included either way.</p>
                  </div>
                </div>
              </div>
            </EditorialReveal>

            <EditorialReveal delayMs={120} className="lg:col-span-5">
              <div className="lantern-bg sticky top-[96px] bg-[#16120E] p-6 text-[#F7F2E8] md:p-8">
                <div className="flex items-start justify-between gap-4 border-b border-[#F7F2E8]/12 pb-5">
                  <div>
                    <p className="font-mono text-[9.5px] uppercase tracking-[0.26em] text-[#C59B5F]">Itemised Estimate</p>
                    <h3 className="mt-2 font-serif text-[30px] leading-none">{quoteResult.circuit.name}</h3>
                    <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#F7F2E8]/55">
                      {quote.guests} guests · {quote.nights} nights / {quoteResult.days} days · {quote.tier}
                    </p>
                  </div>
                  <span className="font-serif text-5xl italic text-[#C59B5F]/70">{quoteResult.circuit.index}</span>
                </div>
                <ul className="divide-y divide-[#F7F2E8]/10">
                  {quoteResult.lines.map((l) => (
                    <li key={l.label} className="flex items-start justify-between gap-4 py-3.5">
                      <div>
                        <p className="text-[13.5px]">{l.label}</p>
                        <p className="mt-0.5 font-mono text-[10px] text-[#F7F2E8]/50">{l.detail}</p>
                      </div>
                      <div className="text-right font-mono tabular-nums">
                        <p className="text-[13px] text-[#E9D3AC]">{quoteResult.displayCurrency === "KSh" ? formatKsh(l.ksh) : formatUsd(l.usd)}</p>
                        <p className="text-[10px] text-[#F7F2E8]/45">{quoteResult.displayCurrency === "KSh" ? formatUsd(l.usd) : formatKsh(l.ksh)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="mt-2 border-t border-[#C59B5F]/40 pt-5">
                  <div className="flex items-end justify-between gap-4">
                    <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#F7F2E8]/60">Estimated total</p>
                    <div className="text-right">
                      <p className="font-serif text-[40px] leading-none tabular-nums text-[#DDBB86]">{quoteResult.displayCurrency === "KSh" ? formatKsh(quoteResult.totalKsh) : formatUsd(quoteResult.totalUsd)}</p>
                      <p className="mt-1 font-mono text-[11px] tabular-nums text-[#F7F2E8]/55">{quoteResult.displayCurrency === "KSh" ? "≈ " + formatUsd(quoteResult.totalUsd) : "≈ " + formatKsh(quoteResult.totalKsh)}</p>
                    </div>
                  </div>
                  <p className="mt-3 text-right font-mono text-[10px] tabular-nums text-[#F7F2E8]/45">
                    Per person · {formatKsh(quoteResult.perPersonKsh)} / {formatUsd(quoteResult.perPersonUsd)}
                  </p>
                </div>
                <button type="button" onClick={() => requestBooking(quote)} className="group mt-6 flex w-full items-center justify-center gap-3 bg-[#A44A2D] py-4 font-mono text-[11px] uppercase tracking-[0.22em] text-[#F7F2E8] transition-colors hover:bg-[#8C3D24]">
                  Request this expedition
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-500 group-hover:translate-x-1" />
                </button>
                <p className="mt-3 text-center font-mono text-[9px] uppercase tracking-[0.2em] text-[#F7F2E8]/40">Pre-fills the booking desk · No payment now</p>
              </div>
            </EditorialReveal>
          </div>
        </div>
      </section>

      {/* ============ BUSH TO BEACH ============ */}
      <section id="coast" className="grain relative scroll-mt-16 overflow-hidden bg-[#16120E] text-[#F7F2E8]">
        <div className="absolute inset-0">
          <img src="/images/diani-retreat.webp" alt="Swahili-modern beachfront villa terrace in Diani" className="animate-drift h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#16120E]/90 via-[#16120E]/55 to-[#16120E]/15" />
        </div>
        <div className="relative mx-auto grid min-h-[78svh] max-w-[1440px] items-end gap-10 px-5 py-20 md:px-10 md:py-28 lg:grid-cols-12">
          <EditorialReveal className="lg:col-span-7">
            <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#DDBB86]">04°19′S 39°35′E · Diani Beach</p>
            <h2 className="mt-5 font-serif text-[clamp(2.8rem,7vw,7rem)] leading-[0.9] tracking-[-0.02em]">
              From the dust <br />
              <span className="italic text-[#E9D3AC]">to the tide.</span>
            </h2>
            <p className="mt-6 max-w-[480px] text-[14px] leading-relaxed text-[#F7F2E8]/80">
              End your expedition in a whitewashed coral-stone villa above the reef. Private chefs, sunset dhows and a house team who remember how you take your coffee.
            </p>
            <button
              type="button"
              onClick={() => {
                selectCircuitEverywhere("bush-to-beach");
                scrollTo("quote");
              }}
              className="mt-8 inline-flex items-center gap-3 border border-[#C59B5F] px-6 py-3.5 font-mono text-[10.5px] uppercase tracking-[0.2em] text-[#DDBB86] transition-colors hover:bg-[#C59B5F] hover:text-[#16120E]"
            >
              Plan Bush-to-Beach <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </EditorialReveal>
          <EditorialReveal delayMs={150} className="lg:col-span-5">
            <div className="ml-auto grid max-w-[420px] grid-cols-2 border border-[#F7F2E8]/20 bg-[#16120E]/55 backdrop-blur-md">
              {[
                ["1 hr 10", "Wilson → Ukunda flight"],
                ["04", "Beachfront villas"],
                ["26°", "Indian Ocean, avg."],
                ["Reef", "Snorkel from the shore"],
              ].map(([a, b], i) => (
                <div key={b} className={"p-5 " + (i % 2 === 0 ? "border-r border-[#F7F2E8]/15 " : "") + (i < 2 ? "border-b border-[#F7F2E8]/15" : "")}>
                  <p className="font-serif text-4xl text-[#DDBB86]">{a}</p>
                  <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.2em] text-[#F7F2E8]/65">{b}</p>
                </div>
              ))}
            </div>
          </EditorialReveal>
        </div>
      </section>

      {/* ============ BOOKING ============ */}
      <BookingDesk prefill={bookingPrefill} quote={quote} />

      {/* ============ FOOTER ============ */}
      <footer className="lantern-bg border-t border-[#F7F2E8]/10 bg-[#16120E] px-5 pb-8 pt-16 text-[#F7F2E8] md:px-10 md:pt-24">
        <div className="mx-auto max-w-[1440px]">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:col-span-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#C59B5F]">Begin the journey</p>
              <p className="mt-4 font-serif text-[clamp(2.2rem,4vw,3.6rem)] leading-[0.95]">
                Tell us the month. <span className="italic text-[#E9D3AC]">We&apos;ll find the wild.</span>
              </p>
              <button type="button" onClick={() => setPlannerOpen(true)} className="mt-7 inline-flex items-center gap-2 border border-[#C59B5F] px-5 py-3 font-mono text-[10.5px] uppercase tracking-[0.2em] text-[#C59B5F] transition-colors hover:bg-[#C59B5F] hover:text-[#16120E]">
                <Compass className="h-4 w-4" /> Ask the AI Safari Planner
              </button>
            </div>
            <div className="md:col-span-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#F7F2E8]/50">Expedition Desk</p>
              <p className="mt-4 text-[14px] leading-relaxed text-[#F7F2E8]/80">{BRAND.address}</p>
              <a href={whatsappLink("Hello Mara & Rift Expeditions, I'd like to plan a safari.")} target="_blank" rel="noreferrer" className="mt-3 block font-mono text-[13px] text-[#DDBB86] hover:underline">
                WhatsApp {BRAND.whatsapp}
              </a>
              <a href={"mailto:" + BRAND.email} className="mt-1 block font-mono text-[13px] text-[#DDBB86] hover:underline">
                {BRAND.email}
              </a>
            </div>
            <div className="md:col-span-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#F7F2E8]/50">Explore</p>
              <ul className="mt-4 space-y-2">
                {NAV.map((n) => (
                  <li key={n.href}>
                    <a href={n.href} className="text-[14px] text-[#F7F2E8]/80 hover:text-[#C59B5F]">
                      {n.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div className="md:col-span-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#F7F2E8]/50">Operations</p>
              <ul className="mt-4 space-y-2 text-[14px] text-[#F7F2E8]/80">
                <li>
                  <Link href="/admin" className="hover:text-[#C59B5F]">
                    Expeditions Desk
                  </Link>
                </li>
                <li>
                  <button type="button" onClick={() => setPlannerOpen(true)} className="hover:text-[#C59B5F]">
                    AI Safari Planner
                  </button>
                </li>
              </ul>
            </div>
          </div>
          <p aria-hidden className="mt-16 select-none whitespace-nowrap font-serif text-[clamp(3.4rem,13.5vw,13rem)] leading-[0.8] tracking-[-0.03em] text-[#F7F2E8]/[0.07]">
            MARA <span className="italic">&amp;</span> RIFT
          </p>
          <div className="mt-6 flex flex-col gap-3 border-t border-[#F7F2E8]/10 pt-5 font-mono text-[9.5px] uppercase tracking-[0.2em] text-[#F7F2E8]/45 sm:flex-row sm:items-center sm:justify-between">
            <span>© 2026 Mara &amp; Rift Expeditions · Nairobi, Kenya</span>
            <span>Template by Origin Technologies</span>
          </div>
        </div>
      </footer>

      {/* Day-by-day drawer */}
      <div className={"fixed inset-0 z-[65] transition-opacity duration-500 " + (drawerCircuit ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0")} aria-hidden={!drawerCircuit}>
        <button type="button" aria-label="Close itinerary" onClick={() => setDrawerCircuit(null)} className="absolute inset-0 bg-[#16120E]/60 backdrop-blur-[2px]" />
        <aside className={"absolute right-0 top-0 flex h-full w-full flex-col bg-[#F7F2E8] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:w-[560px] " + (drawerCircuit ? "translate-x-0" : "translate-x-full")}>
          {drawerCircuit && (
            <>
              <div className="relative h-[200px] shrink-0 overflow-hidden sm:h-[240px]">
                <img src={drawerCircuit.image} alt={drawerCircuit.name} className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#16120E]/85 to-transparent" />
                <button type="button" aria-label="Close" onClick={() => setDrawerCircuit(null)} className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center bg-[#16120E]/70 text-[#F7F2E8]">
                  <X className="h-4 w-4" />
                </button>
                <div className="absolute bottom-4 left-5 right-5 text-[#F7F2E8]">
                  <p className="font-mono text-[9.5px] uppercase tracking-[0.26em] text-[#DDBB86]">Itinerary {drawerCircuit.index} · Best {drawerCircuit.season}</p>
                  <h3 className="mt-1 font-serif text-[32px] leading-none">{drawerCircuit.name}</h3>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-7">
                <ol className="relative border-l border-[#C59B5F]/50 pl-6">
                  {drawerCircuit.itinerary.map((d) => (
                    <li key={d.day} className="relative pb-7 last:pb-0">
                      <span className="absolute -left-[29px] top-1.5 h-2 w-2 rotate-45 bg-[#A44A2D]" />
                      <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#A44A2D]">{d.day}</p>
                      <p className="mt-1 font-serif text-[24px] leading-tight">{d.title}</p>
                      <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#6B5E50]">{d.detail}</p>
                      <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#16120E]/60">Stay · {d.stay}</p>
                    </li>
                  ))}
                </ol>
                <div className="mt-6 grid grid-cols-2 border border-[#16120E]/14">
                  <div className="border-r border-[#16120E]/14 p-4">
                    <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#6B5E50]">Resident from</p>
                    <p className="mt-1 font-mono text-[16px] tabular-nums">{formatKsh(drawerCircuit.residentKsh)}</p>
                  </div>
                  <div className="p-4">
                    <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-[#6B5E50]">International from</p>
                    <p className="mt-1 font-mono text-[16px] tabular-nums">{formatUsd(drawerCircuit.intlUsd)}</p>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 border-t border-[#16120E]/12 p-4">
                <button
                  type="button"
                  onClick={() => {
                    selectCircuitEverywhere(drawerCircuit.id);
                    setDrawerCircuit(null);
                    setTimeout(() => scrollTo("quote"), 100);
                  }}
                  className="border border-[#16120E] py-3 font-mono text-[10px] uppercase tracking-[0.18em]"
                >
                  Build Quote
                </button>
                <button
                  type="button"
                  onClick={() => requestBooking({ ...quote, circuitId: drawerCircuit.id, nights: drawerCircuit.defaultNights })}
                  className="bg-[#A44A2D] py-3 font-mono text-[10px] uppercase tracking-[0.18em] text-[#F7F2E8]"
                >
                  Request Expedition
                </button>
              </div>
            </>
          )}
        </aside>
      </div>

      <AiConcierge open={plannerOpen} onOpenChange={setPlannerOpen} onAction={handlePlannerAction} />
    </div>
  );
}

/* ================= BOOKING DESK ================= */
function BookingDesk({ prefill, quote }: { prefill: BookingPrefill | null; quote: QuoteState }) {
  const [form, setForm] = useState({
    guest_name: "",
    phone: "",
    email: "",
    circuitId: quote.circuitId,
    tier: quote.tier,
    guests: quote.guests,
    nights: quote.nights,
    travel_date: "",
    accommodation: quote.accommodation,
    includeFlights: quote.includeFlights,
    notes: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ ref: string; whatsappUrl: string } | null>(null);
  const touched = useRef(false);

  useEffect(() => {
    if (prefill) {
      setForm((f) => ({
        ...f,
        circuitId: prefill.circuitId,
        tier: prefill.tier,
        guests: prefill.guests,
        nights: prefill.nights,
        accommodation: prefill.accommodation,
        includeFlights: prefill.includeFlights,
      }));
      setResult(null);
    }
  }, [prefill]);

  useEffect(() => {
    if (!touched.current && !prefill) {
      setForm((f) => ({ ...f, circuitId: quote.circuitId, tier: quote.tier, guests: quote.guests, nights: quote.nights, accommodation: quote.accommodation, includeFlights: quote.includeFlights }));
    }
  }, [quote, prefill]);

  const live = computeQuote({ circuitId: form.circuitId, tier: form.tier, guests: form.guests, nights: form.nights, accommodation: form.accommodation, includeFlights: form.includeFlights });

  const update = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => {
    touched.current = true;
    setForm((f) => ({ ...f, [k]: v }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guest_name: form.guest_name,
          phone: form.phone,
          email: form.email || null,
          circuit_id: form.circuitId,
          traveler_tier: form.tier,
          guests: form.guests,
          nights: form.nights,
          travel_date: form.travel_date || null,
          accommodation_tier: form.accommodation,
          include_flights: form.includeFlights,
          notes: form.notes || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Could not send your request.");
      setResult({ ref: json.booking.ref_code, whatsappUrl: json.whatsappUrl });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send your request.");
    } finally {
      setSubmitting(false);
    }
  };

  const field = "mt-1.5 w-full border-b border-[#16120E]/25 bg-transparent py-2.5 text-[15px] outline-none transition-colors focus:border-[#A44A2D]";
  const label = "font-mono text-[9.5px] uppercase tracking-[0.22em] text-[#6B5E50]";

  return (
    <section id="book" className="scroll-mt-16 bg-[#EFE7D8] px-5 py-20 md:px-10 md:py-28">
      <div className="mx-auto grid max-w-[1440px] gap-10 lg:grid-cols-12">
        <EditorialReveal className="lg:col-span-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#A44A2D]">Booking &amp; Custom Itinerary Desk</p>
          <h2 className="mt-4 font-serif text-[clamp(2.6rem,5.4vw,5.4rem)] leading-[0.92] tracking-[-0.015em]">
            Your expedition <span className="italic">begins with a conversation.</span>
          </h2>
          <p className="mt-6 max-w-[440px] text-[14px] leading-relaxed text-[#6B5E50]">
            Send your request and an expedition designer will confirm availability, tailor the camps and share a formal proposal within one business day.
          </p>
          <div className="mt-10 border-t border-[#16120E]/14 pt-6">
            <p className={label}>Current selection</p>
            <p className="mt-2 font-serif text-[28px] leading-tight">{live.circuit.name}</p>
            <p className="mt-1 font-mono text-[12px] tabular-nums text-[#16120E]/75">
              {form.guests} guests · {form.nights} nights · {live.displayCurrency === "KSh" ? formatKsh(live.totalKsh) : formatUsd(live.totalUsd)}
              <span className="text-[#6B5E50]"> · {live.displayCurrency === "KSh" ? formatUsd(live.totalUsd) : formatKsh(live.totalKsh)}</span>
            </p>
          </div>
          <div className="mt-8 flex items-center gap-4">
            <img src="/images/camp-dining.webp" alt="Lantern-lit bush dinner" className="h-24 w-32 object-cover" />
            <p className="max-w-[260px] text-[12.5px] leading-relaxed text-[#6B5E50]">Every confirmed expedition includes a private lantern-lit bush dinner and a dedicated WhatsApp concierge throughout your journey.</p>
          </div>
        </EditorialReveal>

        <EditorialReveal delayMs={120} className="lg:col-span-7">
          <div className="border border-[#16120E]/14 bg-[#F7F2E8] p-6 md:p-10">
            {result ? (
              <div className="animate-editorial py-6 text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#C59B5F] text-[#A44A2D]">
                  <Check className="h-6 w-6" />
                </span>
                <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.26em] text-[#6B5E50]">Expedition request received</p>
                <p className="mt-2 font-serif text-[64px] leading-none tracking-wide">{result.ref}</p>
                <p className="mx-auto mt-4 max-w-[420px] text-[14px] leading-relaxed text-[#6B5E50]">Thank you. Keep this reference handy — our team will reach out shortly to confirm camps and flights.</p>
                <div className="mt-7 flex flex-wrap justify-center gap-3">
                  <a href={result.whatsappUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 bg-[#16120E] px-5 py-3 font-mono text-[10.5px] uppercase tracking-[0.2em] text-[#C59B5F]">
                    Continue on WhatsApp <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                  <button type="button" onClick={() => setResult(null)} className="border border-[#16120E]/25 px-5 py-3 font-mono text-[10.5px] uppercase tracking-[0.2em]">
                    New request
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={submit} className="grid gap-6 sm:grid-cols-2">
                <label className="block">
                  <span className={label}>Full name *</span>
                  <input required value={form.guest_name} onChange={(e) => update("guest_name", e.target.value)} className={field} placeholder="Amina Odhiambo" />
                </label>
                <label className="block">
                  <span className={label}>Phone / WhatsApp *</span>
                  <input required value={form.phone} onChange={(e) => update("phone", e.target.value)} className={field} placeholder="+254 7…" />
                </label>
                <label className="block">
                  <span className={label}>Email</span>
                  <input type="email" value={form.email} onChange={(e) => update("email", e.target.value)} className={field} placeholder="you@example.com" />
                </label>
                <label className="block">
                  <span className={label}>Preferred travel date</span>
                  <input type="date" value={form.travel_date} onChange={(e) => update("travel_date", e.target.value)} className={field} />
                </label>
                <label className="block sm:col-span-2">
                  <span className={label}>Circuit</span>
                  <select
                    value={form.circuitId}
                    onChange={(e) => {
                      const c = getCircuit(e.target.value);
                      touched.current = true;
                      setForm((f) => ({ ...f, circuitId: c.id, nights: c.defaultNights }));
                    }}
                    className={field}
                  >
                    {CIRCUITS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className={label}>Traveller tier</span>
                  <select value={form.tier} onChange={(e) => update("tier", e.target.value as TravelerTier)} className={field}>
                    {TRAVELER_TIERS.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className={label}>Accommodation</span>
                  <select value={form.accommodation} onChange={(e) => update("accommodation", e.target.value as AccommodationTier)} className={field}>
                    {ACCOMMODATION_TIERS.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className={label}>Guests</span>
                  <input type="number" min={1} max={16} value={form.guests} onChange={(e) => update("guests", Number(e.target.value))} className={field} />
                </label>
                <label className="block">
                  <span className={label}>Nights (3–10)</span>
                  <input type="number" min={3} max={10} value={form.nights} onChange={(e) => update("nights", Number(e.target.value))} className={field} />
                </label>
                <label className="flex items-center gap-3 sm:col-span-2">
                  <input type="checkbox" checked={form.includeFlights} onChange={(e) => update("includeFlights", e.target.checked)} className="h-4 w-4 accent-[#A44A2D]" />
                  <span className="text-[14px]">Include Wilson Airport bush flights</span>
                </label>
                <label className="block sm:col-span-2">
                  <span className={label}>Tell us about your trip</span>
                  <textarea rows={3} value={form.notes} onChange={(e) => update("notes", e.target.value)} className={field + " resize-none"} placeholder="Occasion, dietary needs, preferred camps…" />
                </label>
                {error && <p className="text-[13px] text-[#A44A2D] sm:col-span-2">{error}</p>}
                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#16120E]/12 pt-5 sm:col-span-2">
                  <p className="font-mono text-[11px] tabular-nums text-[#6B5E50]">
                    Estimate · {formatKsh(live.totalKsh)} / {formatUsd(live.totalUsd)}
                  </p>
                  <button type="submit" disabled={submitting} className="inline-flex items-center gap-3 bg-[#A44A2D] px-7 py-3.5 font-mono text-[10.5px] uppercase tracking-[0.2em] text-[#F7F2E8] transition-colors hover:bg-[#8C3D24] disabled:opacity-60">
                    {submitting ? "Sending…" : "Send Booking Request"} <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </form>
            )}
          </div>
        </EditorialReveal>
      </div>
    </section>
  );
}
