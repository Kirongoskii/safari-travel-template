import { NextResponse } from "next/server";
import {
  BRAND,
  CIRCUITS,
  DESTINATIONS,
  computeQuote,
  formatKsh,
  formatUsd,
  getCircuit,
  type AccommodationTier,
  type TravelerTier,
} from "@/data/circuits";

export interface PlannerPrefill {
  circuitId: string;
  tier?: TravelerTier;
  guests?: number;
  nights?: number;
  accommodation?: AccommodationTier;
}

export interface PlannerAction {
  type: "prefill_quote" | "open_circuit" | "open_booking" | "focus_map";
  label: string;
  prefill?: PlannerPrefill;
  circuitId?: string;
  destinationId?: string;
}

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const MONTH_SHORT = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

function extractMonth(q: string): number | undefined {
  for (let i = 0; i < 12; i++) {
    if (new RegExp("\\b" + MONTHS[i] + "\\b").test(q) || new RegExp("\\b" + MONTH_SHORT[i] + "\\b").test(q)) return i;
  }
  return undefined;
}

function extractGuests(q: string): number | undefined {
  const m = q.match(/(?:for|of|party of|group of)\s*(\d{1,2})/i) || q.match(/(\d{1,2})\s*(?:guests?|people|pax|adults|travell?ers|of us)/i);
  if (m) {
    const n = Number(m[1]);
    if (n >= 1 && n <= 16) return n;
  }
  if (/\b(couple|honeymoon|two of us|for two|anniversary)\b/.test(q)) return 2;
  if (/\bsolo\b/.test(q)) return 1;
  if (/\bfamily of (\d)/.test(q)) return Number(q.match(/family of (\d)/)![1]);
  return undefined;
}

function extractNights(q: string): number | undefined {
  const m = q.match(/(\d{1,2})\s*(?:nights?|night)/i);
  if (m) return Math.max(3, Math.min(10, Number(m[1])));
  const d = q.match(/(\d{1,2})\s*days?/i);
  if (d) return Math.max(3, Math.min(10, Number(d[1]) - 1));
  return undefined;
}

function extractTier(q: string): TravelerTier | undefined {
  if (/\b(kenyan?|kenya resident|resident rate|residents?|ksh|shilling)/.test(q)) return "Kenya Resident KSh";
  if (/\b(east african?|eac|ugandan|tanzanian|rwandan)\b/.test(q)) return "East African Resident";
  if (/\b(international|non-resident|non resident|usd|dollar|foreign|overseas|from abroad)\b/.test(q)) return "International USD";
  return undefined;
}

function extractCircuit(q: string): string | undefined {
  if (/\b(beach|diani|coast|ocean|bush.?to.?beach|honeymoon beach)\b/.test(q)) return "bush-to-beach";
  if (/\b(amboseli|kilimanjaro|tsavo|tusker)/.test(q)) return "amboseli-tsavo";
  if (/\b(laikipia|ol pejeta|samburu|rhino|horse)/.test(q)) return "laikipia-samburu";
  if (/\b(mara|migration|wildebeest|crossing)/.test(q)) return "mara-migration";
  return undefined;
}

function monthCircuit(month: number): { circuitId: string; reason: string } {
  if (month >= 6 && month <= 9) return { circuitId: "mara-migration", reason: "the Great Migration herds are in the Maasai Mara, with river crossings most likely from August" };
  if (month === 11 || month <= 1) return { circuitId: "bush-to-beach", reason: "the dry, warm season is perfect for pairing the Mara or Amboseli with the Diani coast" };
  if (month === 2) return { circuitId: "amboseli-tsavo", reason: "clear mornings give the best Kilimanjaro views above Amboseli's elephant herds" };
  return { circuitId: "laikipia-samburu", reason: "the long rains (April–May) make Laikipia and the private conservancies quieter and beautifully green, with lower rates at many lodges" };
}

function buildPlannerReply(message: string): { reply: string; actions: PlannerAction[] } {
  const q = message.toLowerCase();
  const guests = extractGuests(q);
  const nights = extractNights(q);
  const tier = extractTier(q);
  const month = extractMonth(q);
  let circuitId = extractCircuit(q);
  const actions: PlannerAction[] = [];
  const parts: string[] = [];

  const wantsPrice = /\b(price|cost|rate|rates|how much|quote|budget|tariff|compare)\b/.test(q);
  const wantsFees = /\b(park fee|park fees|conservancy fee|fees|entry)\b/.test(q);
  const wantsFlights = /\b(flight|flights|wilson|fly|bush flight|charter)\b/.test(q);
  const wantsBook = /\b(book|reserve|booking|confirm)\b/.test(q);

  if (month !== undefined && !circuitId) {
    const rec = monthCircuit(month);
    circuitId = rec.circuitId;
    const c = getCircuit(circuitId);
    parts.push("For " + MONTHS[month][0].toUpperCase() + MONTHS[month].slice(1) + ", I'd suggest the " + c.name + " — " + rec.reason + ".");
  }

  if (wantsFees) {
    parts.push("Indicative daily park and conservancy fees per adult: Kenya residents about KSh 1,500, East African residents about USD 60, and international visitors about USD 100 in the Mara and private conservancies. Our quotes itemise these separately.");
  }

  if (wantsFlights && !circuitId) {
    const legs = DESTINATIONS.filter((d) => d.id !== "nairobi").map((d) => d.name + " " + d.flight).join(", ");
    parts.push("Scheduled bush flights leave Nairobi Wilson Airport most mornings. Typical flight times: " + legs + ". Light aircraft carry 15 kg of soft luggage per guest.");
  }

  if (circuitId) {
    const c = getCircuit(circuitId);
    const g = guests ?? 2;
    const n = nights ?? c.defaultNights;
    const res = computeQuote({ circuitId: c.id, tier: "Kenya Resident KSh", guests: g, nights: n, accommodation: "Boutique Tented", includeFlights: true });
    const intl = computeQuote({ circuitId: c.id, tier: "International USD", guests: g, nights: n, accommodation: "Boutique Tented", includeFlights: true });
    if (parts.length === 0 || wantsPrice || tier) {
      parts.push(
        "The " + c.name + " (" + c.days + " days, best " + c.season + ") for " + g + " guests over " + n + " nights, including park fees and Wilson flights, is about " +
          formatKsh(res.totalKsh) + " on Kenya resident rates or " + formatUsd(intl.totalUsd) + " for international guests."
      );
    }
    if (!parts.some((p) => p.includes(c.name))) parts.push("The " + c.name + ": " + c.tagline);
    const dest = DESTINATIONS.find((d) => d.id === c.primaryDestination);
    if (dest && dest.id !== "nairobi") parts.push("Wilson → " + dest.name + " is a " + dest.flight + " bush flight; signature stay: " + dest.lodge + ".");
    actions.push({
      type: "prefill_quote",
      label: "Build my " + c.shortName + " quote",
      prefill: { circuitId: c.id, tier, guests: g, nights: n },
    });
    if (dest) actions.push({ type: "focus_map", label: "Show " + dest.name + " on the 3D map", destinationId: dest.id, circuitId: c.id });
  }

  if (wantsPrice && !circuitId) {
    const lines = CIRCUITS.map((c) => c.shortName + ": from " + formatKsh(c.residentKsh) + " resident / " + formatUsd(c.intlUsd) + " international per person").join("; ");
    parts.push("Our per-person 'from' rates for the standard itinerary: " + lines + ". Kenya residents save significantly because park fees and lodge rates are tiered.");
    actions.push({ type: "prefill_quote", label: "Open the quote builder", prefill: { circuitId: "mara-migration", tier } });
  }

  if (parts.length === 0) {
    parts.push(
      "Karibu to " + BRAND.name + ". I can recommend a circuit by travel month (July–October for the Great Migration, December–February for calving season and the coast), compare Kenya resident KSh and international USD rates, explain park fees and Wilson bush flights, and pre-fill your quote."
    );
    actions.push({ type: "prefill_quote", label: "Start a quote", prefill: { circuitId: "mara-migration" } });
  }

  if (wantsBook) actions.push({ type: "open_booking", label: "Request this expedition", circuitId: circuitId ?? "mara-migration" });

  return { reply: parts.join(" "), actions };
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const message = String(body.message ?? "").trim().slice(0, 800);
    if (!message) return NextResponse.json({ error: "Message is required" }, { status: 400 });
    const fallback = buildPlannerReply(message);

    const key = process.env.GEMINI_API_KEY?.trim();
    if (key) {
      try {
        const catalogue = CIRCUITS.map((c) => c.name + " (best " + c.season + ", from " + formatKsh(c.residentKsh) + " resident / " + formatUsd(c.intlUsd) + " international pp)").join("; ");
        const prompt =
          "You are the AI Safari Trip Planner for " + BRAND.name + ", a bespoke private Kenyan safari and coast operator based at Wilson Airport, Nairobi. " +
          "Reply warmly and concisely (2–4 sentences), like a luxury travel designer. Circuits: " + catalogue + ". " +
          "Seasons: Jul–Oct Great Migration in the Mara; Dec–Feb calving and coast; Apr–May long rains. Use the following verified planning notes where relevant: " + fallback.reply +
          "\n\nGuest question: " + message;
        const res = await fetch(
          "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=" + encodeURIComponent(key),
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }], generationConfig: { temperature: 0.6, maxOutputTokens: 260 } }),
            signal: AbortSignal.timeout(8000),
          }
        );
        if (res.ok) {
          const json = await res.json();
          const text = json?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("").trim();
          if (text) return NextResponse.json({ reply: text, actions: fallback.actions, source: "gemini" });
        }
      } catch {
        // fall through to structured planner
      }
    }
    return NextResponse.json({ ...fallback, source: "planner" });
  } catch {
    return NextResponse.json({ error: "Could not process planner request" }, { status: 500 });
  }
}
