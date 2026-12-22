import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase";
import { notifyN8nWebhook } from "@/lib/n8n";
import { CIRCUITS, TRAVELER_TIERS, ACCOMMODATION_TIERS, computeQuote, whatsappLink, type TravelerTier, type AccommodationTier } from "@/data/circuits";

function generateRef(): string {
  return "MRE-" + Math.floor(1000 + Math.random() * 9000);
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const supabase = getSupabaseServerClient();
    let query = supabase.from("safari_bookings").select("*").order("created_at", { ascending: false }).limit(200);
    if (status && status !== "All") query = query.eq("status", status);
    const { data, error } = await query;
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    const { data: inquiries, error: inqErr } = await supabase
      .from("safari_inquiries")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    if (inqErr) return NextResponse.json({ error: inqErr.message }, { status: 500 });

    return NextResponse.json({ bookings: data ?? [], inquiries: inquiries ?? [] });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to load bookings" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const guestName = String(body.guest_name ?? "").trim().slice(0, 120);
    const phone = String(body.phone ?? "").trim().slice(0, 40);
    const email = body.email ? String(body.email).trim().slice(0, 160) : null;
    const circuitId = String(body.circuit_id ?? "").trim();
    const circuitName = String(body.circuit ?? "").trim();
    const tier = String(body.traveler_tier ?? "International USD") as TravelerTier;
    const guests = Number(body.guests ?? 2);
    const nights = Number(body.nights ?? 4);
    const travelDate = body.travel_date ? String(body.travel_date).trim() : null;
    const accommodation = String(body.accommodation_tier ?? "Boutique Tented") as AccommodationTier;
    const includeFlights = body.include_flights === undefined ? true : Boolean(body.include_flights);
    const notes = body.notes ? String(body.notes).trim().slice(0, 1500) : null;

    if (!guestName || !phone) {
      return NextResponse.json({ error: "Please provide your name and phone or WhatsApp number." }, { status: 400 });
    }
    const circuit = CIRCUITS.find((c) => c.id === circuitId) ?? CIRCUITS.find((c) => c.name === circuitName);
    if (!circuit) return NextResponse.json({ error: "Please choose a safari circuit." }, { status: 400 });
    if (!TRAVELER_TIERS.includes(tier)) return NextResponse.json({ error: "Invalid traveler tier." }, { status: 400 });
    if (!ACCOMMODATION_TIERS.includes(accommodation)) return NextResponse.json({ error: "Invalid accommodation tier." }, { status: 400 });
    if (!Number.isFinite(guests) || guests < 1 || guests > 16) return NextResponse.json({ error: "Guests must be between 1 and 16." }, { status: 400 });
    if (!Number.isFinite(nights) || nights < 3 || nights > 10) return NextResponse.json({ error: "Nights must be between 3 and 10." }, { status: 400 });
    if (travelDate && !/^\d{4}-\d{2}-\d{2}$/.test(travelDate)) return NextResponse.json({ error: "Invalid travel date." }, { status: 400 });

    const quote = computeQuote({ circuitId: circuit.id, tier, guests, nights, accommodation, includeFlights });
    const supabase = getSupabaseServerClient();

    let inserted = null;
    let lastError = "";
    for (let attempt = 0; attempt < 4 && !inserted; attempt++) {
      const ref = generateRef();
      const { data, error } = await supabase
        .from("safari_bookings")
        .insert({
          ref_code: ref,
          guest_name: guestName,
          email,
          phone,
          circuit: circuit.name,
          traveler_tier: tier,
          guests: Math.round(guests),
          nights: Math.round(nights),
          travel_date: travelDate,
          accommodation_tier: accommodation,
          include_flights: includeFlights,
          estimated_ksh: quote.totalKsh,
          estimated_usd: quote.totalUsd,
          notes,
          status: "Inquiry",
        })
        .select()
        .single();
      if (!error) inserted = data;
      else {
        lastError = error.message;
        if (!/duplicate|unique/i.test(error.message)) break;
      }
    }

    if (!inserted) return NextResponse.json({ error: lastError || "Could not save booking." }, { status: 500 });

    const whatsappText =
      "Hello Mara & Rift Expeditions! Booking request " + inserted.ref_code + ": " + guestName + " · " + circuit.name + " · " + guests + " guests · " + nights + " nights" +
      (travelDate ? " from " + travelDate : "") + " · " + accommodation + " · " + tier + (includeFlights ? " · with Wilson flights" : "") + ".";

    void notifyN8nWebhook({
      event: "booking.created",
      brand: "Mara & Rift Expeditions",
      ref_code: inserted.ref_code,
      summary: inserted.ref_code + " | " + guestName + " (" + guests + " pax) | " + circuit.name + " | " + nights + " nights | " + tier,
      whatsappText,
      data: inserted as Record<string, unknown>,
      timestamp: new Date().toISOString(),
    });

    return NextResponse.json({ booking: inserted, whatsappText, whatsappUrl: whatsappLink(whatsappText) }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to create booking" }, { status: 500 });
  }
}
