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
import { MobileStickyCta } from "@/components/MobileStickyCta";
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
    <div className="flex h-full w-full items-center justify-center font-mono text-[13px] text-[#D9C9A3] animate-soft-pulse font-medium">
      Loading map…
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
  { href: "#circuits", label: "Safaris" },
  { href: "#map", label: "Map" },
  { href: "#quote", label: "Prices" },
  { href: "#coast", label: "The coast" },
];

function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <a href="#top" className="group flex items-center gap-3">
      <span className={"relative flex h-9 w-9 items-center justify-center rounded-full border " + (dark ? "border-[#2B3324]/30" : "border-[#D9C9A3]/60")}>
        <Compass className="h-4 w-4 text-[#D9C9A3] transition-transform duration-700 group-hover:rotate-45" />
      </span>
      <span className="leading-none">
        <span className={"block font-serif text-[20px] tracking-[-0.01em] " + (dark ? "text-[#2B3324]" : "text-[#F6F3EA]")}>
          Mara &amp; Rift
        </span>
        <span className={"mt-1 block text-[11px] " + (dark ? "text-[#5B6250]" : "text-[#F6F3EA]/70")}>Expeditions</span>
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
  const [featuredCircuitId, setFeaturedCircuitId] = useState<string>(CIRCUITS[0].id);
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
          (scrolled ? "border-b border-[#F6F3EA]/10 bg-[#2B3324]" : "bg-gradient-to-b from-[#2B3324]/70 to-transparent")
        }
      >
        <div className="mx-auto flex h-[68px] max-w-[1440px] items-center justify-between px-5 md:h-[76px] md:px-10">
          <Logo />
          <nav className="hidden items-center gap-6 lg:flex">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} className="group relative whitespace-nowrap text-[14px] text-[#F6F3EA]/85 transition-colors hover:text-[#F6F3EA]">
                {n.label}
                <span className="absolute -bottom-1.5 left-0 h-px w-full origin-left scale-x-0 bg-[#D9C9A3] transition-transform duration-500 group-hover:scale-x-100" />
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2 md:gap-3">
            <a
              href="#book"
              className="hidden whitespace-nowrap bg-[#F6F3EA] px-5 py-2.5 text-[14px] font-medium text-[#2B3324] transition-colors hover:bg-[#E8DCC0] md:inline-flex"
            >
              Plan your trip
            </a>
            <button type="button" aria-label="Open menu" onClick={() => setMenuOpen(true)} className="p-2 text-[#F6F3EA] lg:hidden">
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile menu */}
      <div className={"fixed inset-0 z-[60] bg-[#2B3324] text-[#F6F3EA] transition-opacity duration-500 lg:hidden " + (menuOpen ? "opacity-100" : "pointer-events-none opacity-0")}>
        <div className="flex h-[68px] items-center justify-between px-5">
          <Logo />
          <button type="button" aria-label="Close menu" onClick={() => setMenuOpen(false)} className="p-2">
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="mt-8 flex flex-col px-6">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} onClick={() => setMenuOpen(false)} className="flex items-baseline justify-between border-b border-[#F6F3EA]/12 py-5">
              <span className="font-serif text-3xl">{n.label}</span>
            </a>
          ))}
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              setPlannerOpen(true);
            }}
            className="mt-8 inline-flex items-center justify-center gap-2 border border-[#D9C9A3] py-3.5 font-mono text-[13px] text-[#D9C9A3] font-medium"
          >
            Ask a question
          </button>
          <a href="#book" onClick={() => setMenuOpen(false)} className="mt-3 inline-flex items-center justify-center bg-[#F6F3EA] py-3.5 text-[14px] font-medium text-[#2B3324]">
            Plan your trip
          </a>
        </nav>
      </div>

      {/* ============ HERO ============ */}
      <section className="relative flex min-h-[100svh] flex-col overflow-hidden bg-[#2B3324] text-[#F6F3EA]">
        <div className="absolute inset-0">
          <img src="/images/hero-mara.webp" alt="Luxury canvas safari suite deck overlooking the Maasai Mara at sunset" className="animate-hero-kenburns h-full w-full object-cover object-[60%_50%]" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#1A2016]/82 via-[#1A2016]/35 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1A2016]/94 via-[#1A2016]/24 to-[#1A2016]/45" />
        </div>

        <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-end px-5 pb-7 pt-[104px] md:px-10 md:pb-9 md:pt-[120px] short:pt-[88px] short:pb-5">
          <div className="mx-auto max-w-[920px] text-center">
            <p className="mb-4 font-mono text-[13px] font-medium uppercase tracking-[0.16em] text-[#E5BC6E]">
              Wilson Airport · Private Kenyan Guides · Small Tented Camps
            </p>
            <h1 className="animate-editorial-delay-1 font-serif text-[clamp(3rem,6.6vw,6rem)] short:text-[clamp(2.5rem,8.5svh,4.6rem)] font-normal leading-[0.96] tracking-[-0.025em] text-[#FAF6EC] drop-shadow-[0_8px_32px_rgba(0,0,0,0.55)]">
              Private Kenyan safaris, Mara to Diani.
            </h1>
          </div>

          {/* Expedition Quick-Start Bar */}
          <div className="animate-editorial-delay-3 mt-6 border border-[#F6F3EA]/15 bg-[#2B3324]/85 md:mt-9 short:mt-4">
            <div className="grid grid-cols-2 md:grid-cols-[1.5fr_0.8fr_1.3fr_0.9fr_auto]">
              <label className="relative col-span-2 border-b border-[#F6F3EA]/12 px-4 py-2.5 md:col-span-1 md:border-b-0 md:border-r md:py-3.5">
                <span className="block font-mono text-[13px] text-[#D9C9A3] font-medium">Safari</span>
                <select
                  value={quick.circuitId}
                  onChange={(e) => {
                    const c = getCircuit(e.target.value);
                    setQuick((q) => ({ ...q, circuitId: c.id, nights: c.defaultNights }));
                  }}
                  className="mt-1 w-full appearance-none truncate bg-transparent pr-6 font-serif text-[17px] text-[#F6F3EA] outline-none md:text-[19px]"
                >
                  {CIRCUITS.map((c) => (
                    <option key={c.id} value={c.id} className="bg-[#2B3324]">
                      {c.shortName}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#D9C9A3]" />
              </label>
              <div className="border-b border-r border-[#F6F3EA]/12 px-4 py-2.5 md:border-b-0 md:py-3.5">
                <span className="block font-mono text-[13px] text-[#D9C9A3] font-medium">Guests</span>
                <div className="mt-1 flex items-center gap-3">
                  <button type="button" aria-label="Fewer guests" onClick={() => setQuick((q) => ({ ...q, guests: Math.max(1, q.guests - 1) }))} className="text-[#F6F3EA]/70 hover:text-[#D9C9A3]">
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="font-serif text-[19px] tabular-nums">{quick.guests}</span>
                  <button type="button" aria-label="More guests" onClick={() => setQuick((q) => ({ ...q, guests: Math.min(16, q.guests + 1) }))} className="text-[#F6F3EA]/70 hover:text-[#D9C9A3]">
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <label className="relative border-b border-[#F6F3EA]/12 px-4 py-2.5 md:border-b-0 md:border-r md:py-3.5">
                <span className="block font-mono text-[13px] text-[#D9C9A3] font-medium">Traveller</span>
                <select value={quick.tier} onChange={(e) => setQuick((q) => ({ ...q, tier: e.target.value as TravelerTier }))} className="mt-1 w-full appearance-none bg-transparent pr-5 font-serif text-[17px] text-[#F6F3EA] outline-none md:text-[19px]">
                  {TRAVELER_TIERS.map((t) => (
                    <option key={t} value={t} className="bg-[#2B3324]">
                      {t === "Kenya Resident KSh" ? "Kenya Resident" : t === "East African Resident" ? "East African Res." : "Non-Resident"}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#D9C9A3]" />
              </label>
              <div className="col-span-2 border-b border-[#F6F3EA]/12 px-4 py-2.5 md:col-span-1 md:border-b-0 md:border-r md:py-3.5">
                <span className="block font-mono text-[13px] text-[#D9C9A3] font-medium">Nights</span>
                <div className="mt-1 flex items-center gap-3">
                  <button type="button" aria-label="Fewer nights" onClick={() => setQuick((q) => ({ ...q, nights: Math.max(3, q.nights - 1) }))} className="text-[#F6F3EA]/70 hover:text-[#D9C9A3]">
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="font-serif text-[19px] tabular-nums">{quick.nights}</span>
                  <button type="button" aria-label="More nights" onClick={() => setQuick((q) => ({ ...q, nights: Math.min(10, q.nights + 1) }))} className="text-[#F6F3EA]/70 hover:text-[#D9C9A3]">
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <button type="button" onClick={buildFromQuick} className="group col-span-2 flex items-center justify-center gap-3 bg-[#A44A2D] px-6 py-3.5 font-mono text-[13px] text-[#F6F3EA] transition-colors hover:bg-[#8C3D24] md:col-span-1 md:py-0 font-medium">
                See price
                <ArrowRight className="h-3.5 w-3.5 transition-transform duration-500 group-hover:translate-x-1" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ============ INTRO ============ */}
      <section className="bg-[#F6F3EA] px-5 py-20 md:px-10 md:py-32">
        <div className="mx-auto grid max-w-[1440px] gap-12 lg:grid-cols-12 lg:gap-8">
          <EditorialReveal className="lg:col-span-7">
            <h2 className="font-serif text-[clamp(2.2rem,4.4vw,4rem)] leading-[1.05] tracking-[-0.015em]">
              Fewer vehicles, longer silences, and a Kenya planned around you.
            </h2>
            <div className="mt-10 grid gap-8 border-t border-[#2B3324]/14 pt-8 sm:grid-cols-3">
              {[
                ["18", "Years guiding", "Private guides certified by the Kenya Professional Safari Guides Association."],
                ["06", "Landscapes", "From the Mara escarpment to the Lamu-blue waters of Diani."],
                ["1:6", "Guide ratio", "Private vehicles, private pilots and camps of no more than twelve tents."],
              ].map(([n, l, d]) => (
                <div key={l}>
                  <p className="font-serif text-5xl text-[#A44A2D]">{n}</p>
                  <p className="mt-2 font-mono text-[13px] font-medium ">{l}</p>
                  <p className="mt-2 text-[13px] leading-relaxed text-[#5B6250]">{d}</p>
                </div>
              ))}
            </div>
          </EditorialReveal>
          <EditorialReveal delayMs={150} className="relative lg:col-span-5">
            <div className="relative ml-auto aspect-[4/5] w-[88%] overflow-hidden">
              <img src="/images/wildlife-amboseli.webp" alt="Elephants crossing Amboseli beneath Mount Kilimanjaro" className="animate-drift h-full w-full object-cover" />
            </div>

          </EditorialReveal>
        </div>
      </section>

      {/* ============ CIRCUITS ============ */}

      <section id="circuits" className="scroll-mt-16 bg-[#E9E6D8] px-5 py-20 md:px-10 md:py-28">
        <div className="mx-auto max-w-[1440px]">
          <EditorialReveal className="flex flex-col gap-8 border-b border-[#2B3324]/14 pb-8 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="font-serif text-[clamp(2.2rem,4.4vw,4rem)] leading-[1.05] tracking-[-0.015em]">
                Four signature safaris
              </h2>
            </div>
            <div className="inline-flex self-start border border-[#2B3324]/20 p-1 md:self-auto">
              {(["resident", "international"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPriceMode(m)}
                  className={"px-4 py-2 font-mono text-[13px] transition-colors font-medium " + (priceMode === m ? "bg-[#2B3324] text-[#D9C9A3]" : "text-[#2B3324]/70 hover:text-[#2B3324]")}
                >
                  {m === "resident" ? "Resident · KSh" : "International · USD"}
                </button>
              ))}
            </div>
          </EditorialReveal>

          {/* One presentation: typographic itinerary with the selected safari's photograph */}
          <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:gap-14">
            <ol className="border-t border-[#2B3324]/25 lg:col-span-7">
              {CIRCUITS.map((c, idx) => {
                const selected = c.id === featuredCircuitId;
                return (
                  <li key={c.id} className="border-b border-[#2B3324]/25">
                    <button
                      type="button"
                      onClick={() => setFeaturedCircuitId(c.id)}
                      onMouseEnter={() => setFeaturedCircuitId(c.id)}
                      onFocus={() => setFeaturedCircuitId(c.id)}
                      aria-pressed={selected}
                      className="group grid w-full cursor-pointer grid-cols-[2.2rem_1fr] items-baseline gap-x-3 py-6 text-left sm:grid-cols-[3rem_1fr_auto] sm:gap-x-5 md:py-8"
                    >
                      <span className={"font-mono text-[13px] font-medium tabular-nums transition-colors " + (selected ? "text-[#A44A2D]" : "text-[#2B3324]/45")}>
                        0{idx + 1}
                      </span>
                      <span className="min-w-0">
                        <span
                          className={
                            "block font-serif text-[clamp(1.9rem,3.6vw,3.4rem)] leading-[1.02] tracking-[-0.02em] transition-colors duration-300 " +
                            (selected ? "text-[#2B3324]" : "text-[#2B3324]/40 group-hover:text-[#2B3324]/75")
                          }
                        >
                          {c.name}
                        </span>
                        <span className={"mt-3 block text-[13.5px] leading-relaxed transition-colors " + (selected ? "text-[#4E5543]" : "text-[#5B6250]/70")}>
                          {c.days} days / {c.defaultNights} nights · Best {c.season}
                        </span>
                      </span>
                      <span
                        className={
                          "col-start-2 mt-2 font-mono text-[15px] font-medium tabular-nums transition-colors sm:col-start-3 sm:mt-0 sm:text-[17px] " +
                          (selected ? "text-[#2B3324]" : "text-[#2B3324]/45")
                        }
                      >
                        {priceMode === "resident" ? formatKsh(c.residentKsh) : formatUsd(c.intlUsd)}
                      </span>
                    </button>

                    {/* Mobile: the selected safari opens in place, under its name */}
                    {selected && (
                      <div className="pb-7 lg:hidden">
                        <div className="relative aspect-[4/3] overflow-hidden">
                          <img src={c.image} alt={c.name} className="h-full w-full object-cover" />
                        </div>
                        <p className="mt-4 text-[14.5px] leading-relaxed text-[#3E4536]">{c.tagline}</p>
                        <ul className="mt-3 grid gap-1.5">
                          {c.highlights.map((h) => (
                            <li key={h} className="flex items-center gap-2.5 text-[13.5px] text-[#3E4536]">
                              <span className="h-1 w-1 rotate-45 bg-[#A44A2D]" />
                              {h}
                            </li>
                          ))}
                        </ul>
                        <div className="mt-5 flex flex-wrap gap-2">
                          <button type="button" onClick={() => setDrawerCircuit(c)} className="border border-[#2B3324]/35 px-4 py-2.5 font-mono text-[13px] font-medium text-[#2B3324]">
                            Itinerary
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              selectCircuitEverywhere(c.id);
                              applyPrefill({ circuitId: c.id, tier: priceMode === "resident" ? "Kenya Resident KSh" : "International USD" });
                              scrollTo("quote");
                            }}
                            className="inline-flex items-center gap-2 bg-[#2B3324] px-4 py-2.5 font-mono text-[13px] font-medium text-[#F6F3EA]"
                          >
                            See price <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>

            <EditorialReveal delayMs={120} className="hidden lg:col-span-5 lg:block">
              {(() => {
                const c = CIRCUITS.find((x) => x.id === featuredCircuitId) ?? CIRCUITS[0];
                return (
                  <figure className="lg:sticky lg:top-24">
                    <div className="relative aspect-[4/5] max-h-[640px] overflow-hidden bg-[#2B3324]">
                      {CIRCUITS.map((x) => (
                        <img
                          key={x.id}
                          src={x.image}
                          alt={x.id === c.id ? x.name : ""}
                          aria-hidden={x.id !== c.id}
                          className={"absolute inset-0 h-full w-full object-cover transition-opacity duration-700 " + (x.id === c.id ? "opacity-100" : "opacity-0")}
                        />
                      ))}
                      <span className="absolute left-4 top-4 bg-[#F6F3EA] px-2.5 py-1 text-[12.5px] font-medium text-[#2B3324]">Best {c.season}</span>
                    </div>
                    <figcaption className="mt-5">
                      <p className="font-serif text-[22px] leading-snug text-[#2B3324]">{c.tagline}</p>
                      <ul className="mt-4 grid gap-1.5 border-t border-[#2B3324]/20 pt-4">
                        {c.highlights.map((h) => (
                          <li key={h} className="flex items-center gap-2.5 text-[13.5px] text-[#3E4536]">
                            <span className="h-1 w-1 rotate-45 bg-[#A44A2D]" />
                            {h}
                          </li>
                        ))}
                      </ul>
                      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#2B3324]/20 pt-4">
                        <p className="font-mono text-[12.5px] text-[#5B6250]">
                          From, per person sharing ·{" "}
                          <span className="text-[#5B6250]">
                            {priceMode === "resident" ? "≈ " + formatUsd(c.residentKsh / 129.5) : "≈ " + formatKsh(c.intlUsd * 129.5)}
                          </span>
                        </p>
                        <div className="flex gap-2">
                          <button type="button" onClick={() => setDrawerCircuit(c)} className="border border-[#2B3324]/35 px-4 py-2.5 font-mono text-[13px] font-medium text-[#2B3324] transition-colors hover:border-[#2B3324]">
                            Itinerary
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              selectCircuitEverywhere(c.id);
                              applyPrefill({ circuitId: c.id, tier: priceMode === "resident" ? "Kenya Resident KSh" : "International USD" });
                              scrollTo("quote");
                            }}
                            className="inline-flex items-center gap-2 bg-[#2B3324] px-4 py-2.5 font-mono text-[13px] font-medium text-[#F6F3EA] transition-colors hover:bg-[#3C4633]"
                          >
                            See price <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </figcaption>
                  </figure>
                );
              })()}
            </EditorialReveal>
          </div>
        </div>
      </section>

      {/* ============ 3D MAP ============ */}
      <section id="map" className="lantern-bg relative scroll-mt-16 overflow-hidden bg-[#2B3324] px-5 py-20 text-[#F6F3EA] md:px-10 md:py-28">
        <div className="mx-auto max-w-[1440px]">
          <EditorialReveal className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="font-serif text-[clamp(2.2rem,4.4vw,4rem)] leading-[1.05] tracking-[-0.015em]">
                Where we travel
              </h2>
            </div>
            <p className="max-w-[380px] text-[13.5px] leading-relaxed text-[#F6F3EA]/65">
              Pick a destination to see its flight from Nairobi, the best season and where you&apos;ll stay.
            </p>
          </EditorialReveal>

          <div className="mt-10 grid gap-0 border border-[#F6F3EA]/12 lg:grid-cols-12">
            <div className="relative h-[400px] border-b border-[#F6F3EA]/12 sm:h-[460px] lg:col-span-8 lg:h-[600px] short:lg:h-[440px] lg:border-b-0 lg:border-r">
              <KenyaSafariMap3D selected={mapDest} onSelect={handleMapSelect} />
              <div className="pointer-events-none absolute bottom-4 left-4 font-mono text-[13px] text-[#F6F3EA]/45 font-medium">Drag to turn the map</div>
            </div>
            <div className="flex flex-col lg:col-span-4">
              <div className="grid grid-cols-2 border-b border-[#F6F3EA]/12 sm:grid-cols-3 lg:grid-cols-2">
                {DESTINATIONS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => handleMapSelect(d.id)}
                    className={
                      "border-b border-r border-[#F6F3EA]/10 px-4 py-3 text-left transition-colors " +
                      (mapDest === d.id ? "bg-[#D9C9A3] text-[#2B3324]" : "text-[#F6F3EA]/80 hover:bg-[#F6F3EA]/5")
                    }
                  >
                    <span className="block font-serif text-[17px] leading-tight">{d.id === "nairobi" ? "Nairobi" : d.name}</span>
                  </button>
                ))}
              </div>
              <div key={activeDest.id} className="animate-editorial flex flex-1 flex-col p-6">
                <h3 className="font-serif text-[30px] leading-[1.1]">{activeDest.name}</h3>
                <p className="mt-3 text-[13.5px] leading-relaxed text-[#F6F3EA]/70">{activeDest.note}</p>
                <dl className="mt-6 divide-y divide-[#F6F3EA]/10 border-y border-[#F6F3EA]/10">
                  {[
                    ["Flight from Wilson", activeDest.flight],
                    ["Best season", activeDest.season],
                    ["Signature stay", activeDest.lodge],
                    ["Safari", getCircuit(activeDest.circuitId).name],
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-baseline justify-between gap-4 py-2.5">
                      <dt className="font-mono text-[13px] text-[#F6F3EA]/50 font-medium">{k}</dt>
                      <dd className="text-right font-mono text-[12px] tabular-nums text-[#EFE7D2]">{v}</dd>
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
                    className="inline-flex items-center gap-2 bg-[#D9C9A3] px-4 py-3 font-mono text-[13px] text-[#2B3324] hover:bg-[#E8DCC0] font-medium"
                  >
                    See price <ArrowRight className="h-3 w-3" />
                  </button>
                  <button type="button" onClick={() => setDrawerCircuit(getCircuit(activeDest.circuitId))} className="border border-[#F6F3EA]/30 px-4 py-3 font-mono text-[13px] hover:border-[#D9C9A3] font-medium">
                    Itinerary
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ QUOTE BUILDER ============ */}
      <section id="quote" className="scroll-mt-16 bg-[#F6F3EA] px-5 py-20 md:px-10 md:py-28">
        <div className="mx-auto max-w-[1440px]">
          <EditorialReveal className="grid gap-6 border-b border-[#2B3324]/14 pb-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <h2 className="font-serif text-[clamp(2.2rem,4.4vw,4rem)] leading-[1.05] tracking-[-0.015em]">
                Work out the cost of your trip.
              </h2>
            </div>
            <p className="self-end text-[13.5px] leading-relaxed text-[#5B6250] lg:col-span-4">
              See prices for residents and international visitors, including park fees and flights, in KSh or USD. Our team will confirm the final price.
            </p>
          </EditorialReveal>

          <div className="mt-10 grid gap-6 lg:grid-cols-12">
            <EditorialReveal className="lg:col-span-7">
              <div className="space-y-8">
                <div>
                  <p className="font-mono text-[13px] text-[#5B6250] font-medium">Safari</p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {CIRCUITS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => selectCircuitEverywhere(c.id)}
                        className={
                          "flex items-center justify-between border px-4 py-3.5 text-left transition-colors " +
                          (quote.circuitId === c.id ? "border-[#2B3324] bg-[#2B3324] text-[#F6F3EA]" : "border-[#2B3324]/18 hover:border-[#D9C9A3]")
                        }
                      >
                        <span>
                          <span className="block font-serif text-[20px] leading-tight">{c.shortName}</span>
                        </span>
                        {quote.circuitId === c.id && <Check className="h-4 w-4 text-[#D9C9A3]" />}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="font-mono text-[13px] text-[#5B6250] font-medium">Traveller</p>
                  <div className="mt-3 grid grid-cols-3 border border-[#2B3324]/18">
                    {TRAVELER_TIERS.map((t, i) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => applyPrefill({ tier: t })}
                        className={
                          "px-2 py-3 text-center transition-colors " + (i < 2 ? "border-r border-[#2B3324]/18 " : "") +
                          (quote.tier === t ? "bg-[#A44A2D] text-[#F6F3EA]" : "hover:bg-[#E9E6D8]")
                        }
                      >
                        <span className="block font-serif text-[15px] leading-tight sm:text-[18px]">{t === "Kenya Resident KSh" ? "Kenya Resident" : t === "East African Resident" ? "East African" : "International"}</span>
                        <span className="mt-0.5 block font-mono text-[13px] opacity-70 font-medium">{t === "International USD" ? "USD" : t === "East African Resident" ? "USD · EAC" : "KSh"}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-8 sm:grid-cols-2">
                  <div>
                    <div className="flex items-baseline justify-between">
                      <p className="font-mono text-[13px] text-[#5B6250] font-medium">Guests</p>
                      <p className="font-serif text-3xl tabular-nums">{quote.guests}</p>
                    </div>
                    <input type="range" min={1} max={16} value={quote.guests} onChange={(e) => applyPrefill({ guests: Number(e.target.value) })} className="safari-range mt-4 w-full" aria-label="Guests" />
                  </div>
                  <div>
                    <div className="flex items-baseline justify-between">
                      <p className="font-mono text-[13px] text-[#5B6250] font-medium">Nights</p>
                      <p className="font-serif text-3xl tabular-nums">{quote.nights}</p>
                    </div>
                    <input type="range" min={3} max={10} value={quote.nights} onChange={(e) => applyPrefill({ nights: Number(e.target.value) })} className="safari-range mt-4 w-full" aria-label="Nights" />
                  </div>
                </div>

                <div className="grid gap-8 sm:grid-cols-2">
                  <div>
                    <p className="font-mono text-[13px] text-[#5B6250] font-medium">Accommodation</p>
                    <div className="mt-3 grid gap-2">
                      {ACCOMMODATION_TIERS.map((a) => (
                        <button
                          key={a}
                          type="button"
                          onClick={() => applyPrefill({ accommodation: a })}
                          className={"flex items-center justify-between border px-4 py-3 text-left text-[13.5px] transition-colors " + (quote.accommodation === a ? "border-[#2B3324] bg-[#2B3324] text-[#D9C9A3]" : "border-[#2B3324]/18 hover:border-[#D9C9A3]")}
                        >
                          {a}
                          <span className="font-mono text-[9.5px] tracking-[0.16em] opacity-70">{a === "Boutique Tented" ? "CANVAS & STONE" : "+42%"}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="font-mono text-[13px] text-[#5B6250] font-medium">Flights from Wilson Airport</p>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={quote.includeFlights}
                      onClick={() => applyPrefill({ includeFlights: !quote.includeFlights })}
                      className={"mt-3 flex w-full items-center justify-between border px-4 py-3 text-left transition-colors " + (quote.includeFlights ? "border-[#2B3324] bg-[#2B3324] text-[#F6F3EA]" : "border-[#2B3324]/18")}
                    >
                      <span className="flex items-center gap-3 text-[13.5px]">
                        <Plane className={"h-4 w-4 " + (quote.includeFlights ? "text-[#D9C9A3]" : "text-[#5B6250]")} />
                        Include scheduled bush flights
                      </span>
                      <span className={"relative h-5 w-9 rounded-full transition-colors " + (quote.includeFlights ? "bg-[#D9C9A3]" : "bg-[#2B3324]/20")}>
                        <span className={"absolute top-0.5 h-4 w-4 rounded-full bg-[#F6F3EA] transition-all duration-300 " + (quote.includeFlights ? "left-[18px]" : "left-0.5")} />
                      </span>
                    </button>
                    <p className="mt-2 text-[12px] text-[#5B6250]">Road transfers by private 4×4 Land Cruiser are included either way.</p>
                  </div>
                </div>
              </div>
            </EditorialReveal>

            <EditorialReveal delayMs={120} className="lg:col-span-5">
              <div className="lantern-bg sticky top-[96px] bg-[#2B3324] p-6 text-[#F6F3EA] md:p-8">
                <div className="flex items-start justify-between gap-4 border-b border-[#F6F3EA]/12 pb-5">
                  <div>
                    <p className="font-mono text-[13px] text-[#D9C9A3] font-medium">Your estimate</p>
                    <h3 className="mt-2 font-serif text-[26px] leading-tight">{quoteResult.circuit.name}</h3>
                    <p className="mt-2 font-mono text-[13px] text-[#F6F3EA]/55 font-medium">
                      {quote.guests} guests · {quote.nights} nights / {quoteResult.days} days · {quote.tier}
                    </p>
                  </div>
                  
                </div>
                <ul className="divide-y divide-[#F6F3EA]/10">
                  {quoteResult.lines.map((l) => (
                    <li key={l.label} className="flex items-start justify-between gap-4 py-3.5">
                      <div>
                        <p className="text-[13.5px]">{l.label}</p>
                        <p className="mt-0.5 font-mono text-[10px] text-[#F6F3EA]/50">{l.detail}</p>
                      </div>
                      <div className="text-right font-mono tabular-nums">
                        <p className="text-[13px] text-[#EFE7D2]">{quoteResult.displayCurrency === "KSh" ? formatKsh(l.ksh) : formatUsd(l.usd)}</p>
                        <p className="text-[10px] text-[#F6F3EA]/45">{quoteResult.displayCurrency === "KSh" ? formatUsd(l.usd) : formatKsh(l.ksh)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="mt-2 border-t border-[#D9C9A3]/40 pt-5">
                  <div className="flex items-end justify-between gap-4">
                    <p className="font-mono text-[13px] text-[#F6F3EA]/60 font-medium">Estimated total</p>
                    <div className="text-right">
                      <p className="font-serif text-[40px] leading-none tabular-nums text-[#E8DCC0]">{quoteResult.displayCurrency === "KSh" ? formatKsh(quoteResult.totalKsh) : formatUsd(quoteResult.totalUsd)}</p>
                      <p className="mt-1 font-mono text-[11px] tabular-nums text-[#F6F3EA]/55">{quoteResult.displayCurrency === "KSh" ? "≈ " + formatUsd(quoteResult.totalUsd) : "≈ " + formatKsh(quoteResult.totalKsh)}</p>
                    </div>
                  </div>
                  <p className="mt-3 text-right font-mono text-[12px] tabular-nums text-[#F6F3EA]/60">
                    Per person · {formatKsh(quoteResult.perPersonKsh)} / {formatUsd(quoteResult.perPersonUsd)}
                  </p>
                </div>
                <button type="button" onClick={() => requestBooking(quote)} className="group mt-6 flex w-full items-center justify-center gap-3 bg-[#A44A2D] py-4 font-mono text-[13px] text-[#F6F3EA] transition-colors hover:bg-[#8C3D24] font-medium">
                  Request this trip
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-500 group-hover:translate-x-1" />
                </button>
                <p className="mt-3 text-center font-mono text-[13px] text-[#F6F3EA]/40 font-medium">No payment needed now</p>
              </div>
            </EditorialReveal>
          </div>
        </div>
      </section>

      {/* ============ BUSH TO BEACH ============ */}
      <section id="coast" className="grain relative scroll-mt-16 overflow-hidden bg-[#2B3324] text-[#F6F3EA]">
        <div className="absolute inset-0">
          <img src="/images/diani-retreat.webp" alt="Swahili-modern beachfront villa terrace in Diani" className="animate-drift h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#2B3324]/90 via-[#2B3324]/55 to-[#2B3324]/15" />
        </div>
        <div className="relative mx-auto grid min-h-[78svh] max-w-[1440px] items-end gap-10 px-5 py-20 md:px-10 md:py-28 lg:grid-cols-12">
          <EditorialReveal className="lg:col-span-7">
            <h2 className="font-serif text-[clamp(2.2rem,4.4vw,4rem)] leading-[1.05] tracking-[-0.02em]">
              From the savannah to the sea.
            </h2>
            <p className="mt-6 max-w-[480px] text-[14px] leading-relaxed text-[#F6F3EA]/80">
              End your expedition in a whitewashed coral-stone villa above the reef. Private chefs, sunset dhows and a house team who remember how you take your coffee.
            </p>
            <button
              type="button"
              onClick={() => {
                selectCircuitEverywhere("bush-to-beach");
                scrollTo("quote");
              }}
              className="mt-8 inline-flex items-center gap-3 border border-[#D9C9A3] px-6 py-3.5 font-mono text-[13px] text-[#E8DCC0] transition-colors hover:bg-[#D9C9A3] hover:text-[#2B3324] font-medium"
            >
              Plan a safari and beach trip <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </EditorialReveal>
          <EditorialReveal delayMs={150} className="lg:col-span-5">
            <div className="ml-auto grid max-w-[420px] grid-cols-2 border border-[#F6F3EA]/20 bg-[#2B3324]/55 backdrop-blur-md">
              {[
                ["1 hr 10", "Wilson → Ukunda flight"],
                ["04", "Beachfront villas"],
                ["26°", "Indian Ocean, avg."],
                ["Reef", "Snorkel from the shore"],
              ].map(([a, b], i) => (
                <div key={b} className={"p-5 " + (i % 2 === 0 ? "border-r border-[#F6F3EA]/15 " : "") + (i < 2 ? "border-b border-[#F6F3EA]/15" : "")}>
                  <p className="font-serif text-4xl text-[#E8DCC0]">{a}</p>
                  <p className="mt-1 font-mono text-[13px] text-[#F6F3EA]/65 font-medium">{b}</p>
                </div>
              ))}
            </div>
          </EditorialReveal>
        </div>
      </section>

      {/* ============ BOOKING ============ */}
      <BookingDesk prefill={bookingPrefill} quote={quote} />

      {/* ============ FOOTER ============ */}
      <footer className="lantern-bg border-t border-[#F6F3EA]/10 bg-[#2B3324] px-5 pb-8 pt-16 text-[#F6F3EA] md:px-10 md:pt-24">
        <div className="mx-auto max-w-[1440px]">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:col-span-5">
              <p className="font-serif text-[clamp(2rem,3.4vw,3rem)] leading-[1.05]">
                Tell us the month. We&apos;ll find the wild.
              </p>
              <button type="button" onClick={() => setPlannerOpen(true)} className="mt-7 inline-flex items-center gap-2 border border-[#D9C9A3] px-5 py-3 font-mono text-[13px] text-[#D9C9A3] transition-colors hover:bg-[#D9C9A3] hover:text-[#2B3324] font-medium">
                Ask a question
              </button>
            </div>
            <div className="md:col-span-3">
              <p className="font-mono text-[13px] text-[#F6F3EA]/50 font-medium">Contact</p>
              <p className="mt-4 text-[14px] leading-relaxed text-[#F6F3EA]/80">{BRAND.address}</p>
              <a href={whatsappLink("Hello Mara & Rift Expeditions, I'd like to plan a safari.")} target="_blank" rel="noreferrer" className="mt-3 block font-mono text-[13px] text-[#E8DCC0] hover:underline">
                WhatsApp {BRAND.whatsapp}
              </a>
              <a href={"mailto:" + BRAND.email} className="mt-1 block font-mono text-[13px] text-[#E8DCC0] hover:underline">
                {BRAND.email}
              </a>
            </div>
            <div className="md:col-span-2">
              <p className="font-mono text-[13px] text-[#F6F3EA]/50 font-medium">Explore</p>
              <ul className="mt-4 space-y-2">
                {NAV.map((n) => (
                  <li key={n.href}>
                    <a href={n.href} className="text-[14px] text-[#F6F3EA]/80 hover:text-[#D9C9A3]">
                      {n.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div className="md:col-span-2">
              <p className="font-mono text-[13px] text-[#F6F3EA]/50 font-medium">More</p>
              <ul className="mt-4 space-y-2 text-[14px] text-[#F6F3EA]/80">
                <li>
                  <Link href="/admin" className="hover:text-[#D9C9A3]">
                    Staff login
                  </Link>
                </li>
                <li>
                  <a href="#book" className="hover:text-[#D9C9A3]">
                    Plan your trip
                  </a>
                </li>
              </ul>
            </div>
          </div>
          <p aria-hidden className="mt-16 select-none whitespace-nowrap font-serif text-[clamp(2.6rem,10vw,10rem)] leading-[0.9] tracking-[-0.03em] text-[#F6F3EA]/[0.07]">
            MARA &amp; RIFT
          </p>
          <div className="mt-6 flex flex-col gap-3 border-t border-[#F6F3EA]/10 pt-5 font-mono text-[13px] text-[#F6F3EA]/45 sm:flex-row sm:items-center sm:justify-between font-medium">
            <span>© 2026 Mara &amp; Rift Expeditions · Nairobi, Kenya</span>
            <span>Website by Origin Technologies</span>
          </div>
        </div>
      </footer>

      {/* Day-by-day drawer */}
      <div className={"fixed inset-0 z-[65] transition-opacity duration-500 " + (drawerCircuit ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0")} aria-hidden={!drawerCircuit}>
        <button type="button" aria-label="Close itinerary" onClick={() => setDrawerCircuit(null)} className="absolute inset-0 bg-[#2B3324]/60 backdrop-blur-[2px]" />
        <aside className={"absolute right-0 top-0 flex h-full w-full flex-col bg-[#F6F3EA] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:w-[560px] " + (drawerCircuit ? "translate-x-0" : "translate-x-full")}>
          {drawerCircuit && (
            <>
              <div className="relative h-[200px] shrink-0 overflow-hidden sm:h-[240px]">
                <img src={drawerCircuit.image} alt={drawerCircuit.name} className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#2B3324]/85 to-transparent" />
                <button type="button" aria-label="Close" onClick={() => setDrawerCircuit(null)} className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center bg-[#2B3324]/70 text-[#F6F3EA]">
                  <X className="h-4 w-4" />
                </button>
                <div className="absolute bottom-4 left-5 right-5 text-[#F6F3EA]">
                  <p className="font-mono text-[13px] text-[#E8DCC0] font-medium">Itinerary {drawerCircuit.index} · Best {drawerCircuit.season}</p>
                  <h3 className="mt-1 font-serif text-[32px] leading-none">{drawerCircuit.name}</h3>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-7">
                <ol className="relative border-l border-[#D9C9A3]/50 pl-6">
                  {drawerCircuit.itinerary.map((d) => (
                    <li key={d.day} className="relative pb-7 last:pb-0">
                      <span className="absolute -left-[29px] top-1.5 h-2 w-2 rotate-45 bg-[#A44A2D]" />
                      <p className="font-mono text-[13px] text-[#A44A2D] font-medium">{d.day}</p>
                      <p className="mt-1 font-serif text-[24px] leading-tight">{d.title}</p>
                      <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#5B6250]">{d.detail}</p>
                      <p className="mt-1.5 font-mono text-[13px] text-[#2B3324]/60 font-medium">Stay · {d.stay}</p>
                    </li>
                  ))}
                </ol>
                <div className="mt-6 grid grid-cols-2 border border-[#2B3324]/14">
                  <div className="border-r border-[#2B3324]/14 p-4">
                    <p className="font-mono text-[13px] text-[#5B6250] font-medium">Resident from</p>
                    <p className="mt-1 font-mono text-[16px] tabular-nums">{formatKsh(drawerCircuit.residentKsh)}</p>
                  </div>
                  <div className="p-4">
                    <p className="font-mono text-[13px] text-[#5B6250] font-medium">International from</p>
                    <p className="mt-1 font-mono text-[16px] tabular-nums">{formatUsd(drawerCircuit.intlUsd)}</p>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 border-t border-[#2B3324]/12 p-4">
                <button
                  type="button"
                  onClick={() => {
                    selectCircuitEverywhere(drawerCircuit.id);
                    setDrawerCircuit(null);
                    setTimeout(() => scrollTo("quote"), 100);
                  }}
                  className="border border-[#2B3324] py-3 font-mono text-[13px] font-medium "
                >
                  See price
                </button>
                <button
                  type="button"
                  onClick={() => requestBooking({ ...quote, circuitId: drawerCircuit.id, nights: drawerCircuit.defaultNights })}
                  className="bg-[#A44A2D] py-3 font-mono text-[13px] text-[#F6F3EA] font-medium"
                >
                  Request Expedition
                </button>
              </div>
            </>
          )}
        </aside>
      </div>

      <MobileStickyCta hidden={plannerOpen || menuOpen} />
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
  const [bookStep, setBookStep] = useState<1 | 2>(1);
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

  const bookStep1Ref = useRef<HTMLDivElement>(null);

  const validateBookStep1 = (): boolean => {
    const container = bookStep1Ref.current;
    if (!container) return true;
    const controls = Array.from(
      container.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>("input, select, textarea")
    );
    for (const el of controls) {
      if (!el.checkValidity()) {
        el.reportValidity();
        el.focus();
        return false;
      }
    }
    return true;
  };

  const advanceBookStep = () => {
    if (validateBookStep1()) setBookStep(2);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (bookStep === 1) {
      advanceBookStep();
      return;
    }
    if (!validateBookStep1()) {
      setBookStep(1);
      setTimeout(() => validateBookStep1(), 0);
      return;
    }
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

  const field = "mt-1.5 w-full border-b border-[#2B3324]/25 bg-transparent py-2.5 text-[15px] outline-none transition-colors focus:border-[#A44A2D]";
  const label = "font-mono text-[13px] text-[#5B6250] font-medium";

  return (
    <section id="book" className="scroll-mt-16 bg-[#E9E6D8] px-5 py-20 md:px-10 md:py-28">
      <div className="mx-auto grid max-w-[1440px] gap-10 lg:grid-cols-12">
        <EditorialReveal className="lg:col-span-5">
          <h2 className="font-serif text-[clamp(2.2rem,4.4vw,4rem)] leading-[1.05] tracking-[-0.015em]">
            Let&apos;s plan your trip.
          </h2>
          <p className="mt-6 max-w-[440px] text-[14px] leading-relaxed text-[#5B6250]">
            Send your request and our team will confirm availability, tailor the camps and share a formal proposal within one business day.
          </p>
          <div className="mt-10 border-t border-[#2B3324]/14 pt-6">
            <p className={label}>Current selection</p>
            <p className="mt-2 font-serif text-[28px] leading-tight">{live.circuit.name}</p>
            <p className="mt-1 font-mono text-[12px] tabular-nums text-[#2B3324]/75">
              {form.guests} guests · {form.nights} nights · {live.displayCurrency === "KSh" ? formatKsh(live.totalKsh) : formatUsd(live.totalUsd)}
              <span className="text-[#5B6250]"> · {live.displayCurrency === "KSh" ? formatUsd(live.totalUsd) : formatKsh(live.totalKsh)}</span>
            </p>
          </div>
          <div className="mt-8 flex items-center gap-4">
            <img src="/images/camp-dining.webp" alt="Lantern-lit bush dinner" className="h-24 w-32 object-cover" />
            <p className="max-w-[260px] text-[12.5px] leading-relaxed text-[#5B6250]">Every confirmed expedition includes a private lantern-lit bush dinner and a dedicated WhatsApp concierge throughout your journey.</p>
          </div>
        </EditorialReveal>

        <EditorialReveal delayMs={120} className="lg:col-span-7">
          <div className="border border-[#2B3324]/14 bg-[#F6F3EA] p-6 md:p-10">
            {result ? (
              <div className="animate-editorial py-6 text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#D9C9A3] text-[#A44A2D]">
                  <Check className="h-6 w-6" />
                </span>
                <p className="mt-5 font-mono text-[13px] text-[#A44A2D] font-semibold">Expedition request received</p>
                <p className="mt-2 font-serif text-[44px] leading-none">{result.ref}</p>
                <p className="mx-auto mt-4 max-w-[440px] text-[14px] leading-relaxed text-[#5B6250]">Your safari request is in. Keep reference <strong className="text-[#2B3324]">{result.ref}</strong> handy.</p>
                <div className="mx-auto mt-5 max-w-[440px] border border-[#2B3324]/14 bg-[#E9E6D8]/60 p-4 text-left text-[13px] leading-relaxed text-[#5B6250]">
                  <p className="font-semibold text-[#2B3324]">What happens next</p>
                  <ul className="mt-1.5 space-y-1">
                    <li>1. Our team will confirm availability, tailor your camps, and share a formal proposal within one business day.</li>
                    <li>2. You can also continue directly with your dedicated WhatsApp concierge below.</li>
                  </ul>
                </div>
                <div className="mt-7 flex flex-wrap justify-center gap-3">
                  <a href={result.whatsappUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 bg-[#2B3324] px-5 py-3 font-mono text-[13px] font-medium text-[#D9C9A3] transition-all hover:bg-[#3A4531] active:scale-[0.98]">
                    Continue on WhatsApp <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                  <button type="button" onClick={() => { setResult(null); setBookStep(1); }} className="cursor-pointer border border-[#2B3324]/25 px-5 py-3 font-mono text-[13px] font-medium transition-all hover:border-[#2B3324] active:scale-[0.98]">
                    New request
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={submit}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && bookStep === 1 && (e.target as HTMLElement).tagName !== "TEXTAREA" && (e.target as HTMLElement).tagName !== "BUTTON") {
                    e.preventDefault();
                    advanceBookStep();
                  }
                }}
                onInvalidCapture={(e) => {
                  if (bookStep === 2 && bookStep1Ref.current?.contains(e.target as Node)) {
                    e.preventDefault();
                    const target = e.target as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
                    setBookStep(1);
                    setTimeout(() => { target.reportValidity(); target.focus(); }, 0);
                  }
                }}
                className="space-y-6"
              >
                <div>
                  <div className="flex items-center justify-between text-[12px] font-medium text-[#5B6250]">
                    <span>Step {bookStep} of 2 · {bookStep === 1 ? "Your details & travel date" : "Safari & camp preferences"}</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden bg-[#2B3324]/10" role="progressbar" aria-valuenow={bookStep} aria-valuemin={1} aria-valuemax={2} aria-valuetext={`Step ${bookStep} of 2`}>
                    <div className="h-full bg-[#A44A2D] transition-all duration-300" style={{ width: bookStep === 1 ? "35%" : "80%" }} />
                  </div>
                </div>
                <div ref={bookStep1Ref} className={bookStep === 1 ? "grid gap-6 sm:grid-cols-2" : "hidden"}>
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
                <div className="sm:col-span-2">
                  <button type="button" onClick={advanceBookStep} data-step-next className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 bg-[#A44A2D] px-7 py-3.5 text-[14px] font-semibold text-[#F6F3EA] transition-all hover:bg-[#8C3D24] active:scale-[0.98] cursor-pointer sm:w-auto">
                    Continue to safari options <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
                </div>
                <div className={bookStep === 2 ? "grid gap-6 sm:grid-cols-2" : "hidden"}>
                <label className="block sm:col-span-2">
                  <span className={label}>Safari</span>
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
                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#2B3324]/12 pt-5 sm:col-span-2">
                  <p className="font-mono text-[11px] tabular-nums text-[#5B6250]">
                    Estimate · {formatKsh(live.totalKsh)} / {formatUsd(live.totalUsd)}
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <button type="button" onClick={() => setBookStep(1)} className="min-h-[48px] border border-[#2B3324]/25 px-4 text-[13.5px] font-medium text-[#2B3324] hover:border-[#2B3324] cursor-pointer">
                      ← Back
                    </button>
                    <button type="submit" disabled={submitting} className="inline-flex min-h-[48px] items-center gap-3 bg-[#A44A2D] px-7 py-3.5 font-mono text-[13px] text-[#F6F3EA] transition-all hover:bg-[#8C3D24] active:scale-[0.98] disabled:opacity-60 font-medium cursor-pointer">
                      {submitting ? "Sending…" : "Send Booking Request"} <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                </div>
              </form>
            )}
          </div>
        </EditorialReveal>
      </div>
    </section>
  );
}
