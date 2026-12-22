export const BRAND = {
  name: "Mara & Rift Expeditions",
  short: "Mara & Rift",
  address: "Wilson Airport Hangar Road & Karen, Nairobi",
  whatsapp: "+254 113 196 070",
  whatsappDigits: "254113196070",
  email: "concierge@maraandrift.co.ke",
};

export type TravelerTier = "Kenya Resident KSh" | "East African Resident" | "International USD";
export type AccommodationTier = "Boutique Tented" | "Ultra-Luxury Conservation";
export type DestinationId = "nairobi" | "mara" | "amboseli" | "laikipia" | "samburu" | "diani";

export const TRAVELER_TIERS: TravelerTier[] = ["Kenya Resident KSh", "East African Resident", "International USD"];
export const ACCOMMODATION_TIERS: AccommodationTier[] = ["Boutique Tented", "Ultra-Luxury Conservation"];

export interface ItineraryDay {
  day: string;
  title: string;
  detail: string;
  stay: string;
}

export interface Circuit {
  id: string;
  index: string;
  name: string;
  shortName: string;
  tagline: string;
  defaultNights: number;
  days: number;
  destinations: DestinationId[];
  primaryDestination: DestinationId;
  image: string;
  season: string;
  /** Per-person package price in USD for the default nights (international) */
  intlUsd: number;
  /** Per-person package price in KSh for the default nights (Kenya resident) */
  residentKsh: number;
  highlights: string[];
  itinerary: ItineraryDay[];
}

export const CIRCUITS: Circuit[] = [
  {
    id: "mara-migration",
    index: "01",
    name: "Great Migration Mara 4-Day",
    shortName: "Great Migration Mara",
    tagline: "River crossings, balloon dawn and a private conservancy camp on the Mara River.",
    defaultNights: 3,
    days: 4,
    destinations: ["nairobi", "mara"],
    primaryDestination: "mara",
    image: "/images/hero-mara.webp",
    season: "Jul – Oct",
    intlUsd: 3450,
    residentKsh: 118000,
    highlights: ["Private conservancy game drives", "Sunrise balloon with champagne bush breakfast", "Guided Maasai walking safari"],
    itinerary: [
      { day: "Day 01", title: "Wilson → Mara North", detail: "Morning bush flight from Wilson Airport. Afternoon game drive across the Mara North Conservancy as the herds gather.", stay: "Mara North canvas suite" },
      { day: "Day 02", title: "The Mara River", detail: "Full day following the migration with a private guide and tracker, picnic lunch beneath a fig tree on the riverbank.", stay: "Mara North canvas suite" },
      { day: "Day 03", title: "Balloon & Bush Dinner", detail: "Pre-dawn balloon flight over the plains, champagne breakfast, sundowners on the escarpment and a lantern-lit bush dinner.", stay: "Mara North canvas suite" },
      { day: "Day 04", title: "Mara → Wilson", detail: "Early walking safari with Maasai guides, then the midday flight back to Nairobi Wilson.", stay: "—" },
    ],
  },
  {
    id: "amboseli-tsavo",
    index: "02",
    name: "Amboseli & Tsavo Elephants 5-Day",
    shortName: "Amboseli & Tsavo",
    tagline: "Kilimanjaro at first light, great tuskers and the red elephants of Tsavo.",
    defaultNights: 4,
    days: 5,
    destinations: ["nairobi", "amboseli"],
    primaryDestination: "amboseli",
    image: "/images/wildlife-amboseli.webp",
    season: "Jan – Feb · Jun – Oct",
    intlUsd: 3980,
    residentKsh: 142000,
    highlights: ["Kilimanjaro sunrise with elephant herds", "Observation hides at the swamps", "Tsavo West & Mzima Springs"],
    itinerary: [
      { day: "Day 01", title: "Wilson → Amboseli", detail: "Fly south-east to Amboseli, lunch at camp, golden-hour drive with Kilimanjaro behind the herds.", stay: "Amboseli tented camp" },
      { day: "Day 02", title: "Elephant Families", detail: "Dawn drive to Enkongo Narok swamp, time with the Amboseli Trust elephant researchers.", stay: "Amboseli tented camp" },
      { day: "Day 03", title: "Amboseli → Tsavo West", detail: "Scenic flight to Tsavo West; afternoon at Mzima Springs and the rhino sanctuary.", stay: "Tsavo stone lodge" },
      { day: "Day 04", title: "Red Elephants", detail: "Full-day exploration of Tsavo's lava flows and waterholes with a specialist guide.", stay: "Tsavo stone lodge" },
      { day: "Day 05", title: "Tsavo → Wilson", detail: "Morning drive, then fly back to Nairobi Wilson in time for onward connections.", stay: "—" },
    ],
  },
  {
    id: "laikipia-samburu",
    index: "03",
    name: "Laikipia Conservation & Samburu 5-Day",
    shortName: "Laikipia & Samburu",
    tagline: "Rhino tracking on foot, northern specials and horseback across the Laikipia plateau.",
    defaultNights: 4,
    days: 5,
    destinations: ["nairobi", "laikipia", "samburu"],
    primaryDestination: "laikipia",
    image: "/images/camp-dining.webp",
    season: "Year-round",
    intlUsd: 4250,
    residentKsh: 156000,
    highlights: ["Black rhino tracking with rangers", "Horseback & camel safaris", "Samburu special five"],
    itinerary: [
      { day: "Day 01", title: "Wilson → Laikipia", detail: "Fly to the Laikipia plateau; afternoon rhino drive with conservancy rangers.", stay: "Laikipia stone & canvas lodge" },
      { day: "Day 02", title: "On Foot & Horseback", detail: "Morning rhino tracking on foot, afternoon horseback ride across open plains.", stay: "Laikipia stone & canvas lodge" },
      { day: "Day 03", title: "Laikipia → Samburu", detail: "Short flight north to Samburu; sundowners on the Ewaso Nyiro river.", stay: "Samburu river camp" },
      { day: "Day 04", title: "Northern Specials", detail: "Search for Grevy's zebra, reticulated giraffe, gerenuk and Somali ostrich.", stay: "Samburu river camp" },
      { day: "Day 05", title: "Samburu → Wilson", detail: "Bush breakfast and flight south to Nairobi Wilson.", stay: "—" },
    ],
  },
  {
    id: "bush-to-beach",
    index: "04",
    name: "Bush-to-Beach Mara + Diani 7-Day",
    shortName: "Bush-to-Beach",
    tagline: "Four days of Mara wilderness, then a private Swahili villa on the Diani shoreline.",
    defaultNights: 6,
    days: 7,
    destinations: ["nairobi", "mara", "diani"],
    primaryDestination: "diani",
    image: "/images/diani-retreat.webp",
    season: "Dec – Mar · Jul – Oct",
    intlUsd: 6890,
    residentKsh: 248000,
    highlights: ["Mara conservancy game drives", "Private bush flight to the coast", "Diani villa with dhow sunset cruise"],
    itinerary: [
      { day: "Day 01", title: "Wilson → Mara", detail: "Bush flight to the Mara, afternoon game drive in a private conservancy.", stay: "Mara canvas suite" },
      { day: "Day 02", title: "Mara Plains", detail: "Full day with private guide and vehicle; big cats and migration herds.", stay: "Mara canvas suite" },
      { day: "Day 03", title: "Balloon Dawn", detail: "Sunrise balloon, walking safari and lantern-lit bush dinner.", stay: "Mara canvas suite" },
      { day: "Day 04", title: "Mara → Diani", detail: "Fly via Wilson to Ukunda for Diani; afternoon by the pool above the reef.", stay: "Diani beachfront villa" },
      { day: "Day 05", title: "Reef & Dhow", detail: "Snorkelling on the reef, sunset dhow cruise with Swahili supper.", stay: "Diani beachfront villa" },
      { day: "Day 06", title: "Slow Coast Day", detail: "Spa treatment, Kisite marine park or simply the Indian Ocean.", stay: "Diani beachfront villa" },
      { day: "Day 07", title: "Diani → Nairobi", detail: "Private transfer and flight to Nairobi for departure.", stay: "—" },
    ],
  },
];

export interface Destination {
  id: DestinationId;
  name: string;
  coord: string;
  lat: number;
  lon: number;
  flight: string;
  season: string;
  lodge: string;
  circuitId: string;
  note: string;
}

export const DESTINATIONS: Destination[] = [
  { id: "nairobi", name: "Nairobi Wilson Hub", coord: "01°19′S 36°48′E", lat: -1.3217, lon: 36.8148, flight: "Departure point", season: "Year-round", lodge: "Private Wilson lounge", circuitId: "mara-migration", note: "All bush flights depart from our Wilson Airport hangar." },
  { id: "mara", name: "Maasai Mara", coord: "01°24′S 35°01′E", lat: -1.4061, lon: 35.008, flight: "45 min", season: "Jul – Oct migration", lodge: "Mara North canvas suite", circuitId: "mara-migration", note: "Private conservancies bordering the reserve, away from the crowds." },
  { id: "amboseli", name: "Amboseli", coord: "02°39′S 37°15′E", lat: -2.6527, lon: 37.2606, flight: "40 min", season: "Jan – Feb · Jun – Oct", lodge: "Amboseli tented camp", circuitId: "amboseli-tsavo", note: "Elephant families beneath Kilimanjaro's snows." },
  { id: "laikipia", name: "Ol Pejeta / Laikipia", coord: "00°01′N 36°54′E", lat: 0.0236, lon: 36.9061, flight: "35 min", season: "Year-round", lodge: "Laikipia stone & canvas lodge", circuitId: "laikipia-samburu", note: "Rhino sanctuary and conservancy-led walking safaris." },
  { id: "samburu", name: "Samburu", coord: "00°34′N 37°32′E", lat: 0.5695, lon: 37.5356, flight: "1 hr 05 min", season: "Jun – Oct · Jan – Feb", lodge: "Samburu river camp", circuitId: "laikipia-samburu", note: "The northern special five along the Ewaso Nyiro." },
  { id: "diani", name: "Diani Coast", coord: "04°19′S 39°35′E", lat: -4.3167, lon: 39.5833, flight: "1 hr 10 min", season: "Dec – Mar · Jul – Oct", lodge: "Diani beachfront villa", circuitId: "bush-to-beach", note: "Swahili-modern villas on the Indian Ocean." },
];

export const USD_TO_KSH = 129.5;

export const TIER_MULTIPLIER: Record<TravelerTier, number> = {
  "Kenya Resident KSh": 1,
  "East African Resident": 1,
  "International USD": 1,
};

const ACCOM_MULTIPLIER: Record<AccommodationTier, number> = {
  "Boutique Tented": 1,
  "Ultra-Luxury Conservation": 1.42,
};

const PARK_FEES = {
  residentKshPerDay: 1500,
  eaUsdPerDay: 60,
  intlUsdPerDay: 100,
};

const FLIGHT_LEG = {
  residentKsh: 34500,
  eaUsd: 290,
  intlUsd: 385,
};

export interface QuoteInput {
  circuitId: string;
  tier: TravelerTier;
  guests: number;
  nights: number;
  accommodation: AccommodationTier;
  includeFlights: boolean;
}

export interface QuoteLine {
  label: string;
  detail: string;
  ksh: number;
  usd: number;
}

export interface QuoteResult {
  circuit: Circuit;
  lines: QuoteLine[];
  totalKsh: number;
  totalUsd: number;
  perPersonKsh: number;
  perPersonUsd: number;
  displayCurrency: "KSh" | "USD";
  days: number;
}

export function getCircuit(id: string): Circuit {
  return CIRCUITS.find((c) => c.id === id) ?? CIRCUITS[0];
}

export function computeQuote(input: QuoteInput): QuoteResult {
  const circuit = getCircuit(input.circuitId);
  const guests = Math.max(1, Math.min(16, Math.round(input.guests || 1)));
  const nights = Math.max(3, Math.min(10, Math.round(input.nights || circuit.defaultNights)));
  const days = nights + 1;
  const nightRatio = 1 + (nights - circuit.defaultNights) * 0.21;
  const accom = ACCOM_MULTIPLIER[input.accommodation] ?? 1;

  // Base package value computed in USD, then converted for residents at resident tariff ratio
  const residentRatio = circuit.residentKsh / (circuit.intlUsd * USD_TO_KSH); // resident discount factor
  const baseUsdPP = circuit.intlUsd * nightRatio * accom;

  let packageKshPP: number;
  let packageUsdPP: number;
  if (input.tier === "Kenya Resident KSh") {
    packageKshPP = baseUsdPP * USD_TO_KSH * residentRatio;
    packageUsdPP = packageKshPP / USD_TO_KSH;
  } else if (input.tier === "East African Resident") {
    packageUsdPP = baseUsdPP * 0.72;
    packageKshPP = packageUsdPP * USD_TO_KSH;
  } else {
    packageUsdPP = baseUsdPP;
    packageKshPP = baseUsdPP * USD_TO_KSH;
  }

  const lines: QuoteLine[] = [];
  lines.push({
    label: circuit.name,
    detail: guests + " guests × " + nights + " nights · " + input.accommodation,
    ksh: Math.round(packageKshPP * guests),
    usd: Math.round(packageUsdPP * guests),
  });

  let feeKsh = 0;
  let feeUsd = 0;
  let feeDetail = "";
  if (input.tier === "Kenya Resident KSh") {
    feeKsh = PARK_FEES.residentKshPerDay * days * guests;
    feeUsd = feeKsh / USD_TO_KSH;
    feeDetail = "KSh " + PARK_FEES.residentKshPerDay.toLocaleString("en-KE") + " per adult / day × " + days + " days";
  } else if (input.tier === "East African Resident") {
    feeUsd = PARK_FEES.eaUsdPerDay * days * guests;
    feeKsh = feeUsd * USD_TO_KSH;
    feeDetail = "USD " + PARK_FEES.eaUsdPerDay + " per adult / day × " + days + " days";
  } else {
    feeUsd = PARK_FEES.intlUsdPerDay * days * guests;
    feeKsh = feeUsd * USD_TO_KSH;
    feeDetail = "USD " + PARK_FEES.intlUsdPerDay + " per adult / day × " + days + " days";
  }
  lines.push({ label: "Park & conservancy fees", detail: feeDetail, ksh: Math.round(feeKsh), usd: Math.round(feeUsd) });

  if (input.includeFlights) {
    const legs = Math.max(1, circuit.destinations.length - 1) + 1; // outbound + return
    let fKsh = 0;
    let fUsd = 0;
    if (input.tier === "Kenya Resident KSh") {
      fKsh = FLIGHT_LEG.residentKsh * legs * guests;
      fUsd = fKsh / USD_TO_KSH;
    } else if (input.tier === "East African Resident") {
      fUsd = FLIGHT_LEG.eaUsd * legs * guests;
      fKsh = fUsd * USD_TO_KSH;
    } else {
      fUsd = FLIGHT_LEG.intlUsd * legs * guests;
      fKsh = fUsd * USD_TO_KSH;
    }
    lines.push({
      label: "Wilson bush flights",
      detail: legs + " sectors × " + guests + " guests · Wilson Airport",
      ksh: Math.round(fKsh),
      usd: Math.round(fUsd),
    });
  }

  const totalKsh = lines.reduce((s, l) => s + l.ksh, 0);
  const totalUsd = lines.reduce((s, l) => s + l.usd, 0);

  return {
    circuit,
    lines,
    totalKsh,
    totalUsd,
    perPersonKsh: Math.round(totalKsh / guests),
    perPersonUsd: Math.round(totalUsd / guests),
    displayCurrency: input.tier === "International USD" || input.tier === "East African Resident" ? "USD" : "KSh",
    days,
  };
}

export function formatKsh(n: number): string {
  return "KSh " + Math.round(n).toLocaleString("en-KE");
}

export function formatUsd(n: number): string {
  return "USD " + Math.round(n).toLocaleString("en-US");
}

export function whatsappLink(text: string): string {
  return "https://wa.me/" + BRAND.whatsappDigits + "?text=" + encodeURIComponent(text);
}
