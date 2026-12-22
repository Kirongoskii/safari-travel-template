import { NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase";
import { notifyN8nWebhook } from "@/lib/n8n";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const guestName = String(body.guest_name ?? "").trim().slice(0, 120);
    const phone = body.phone ? String(body.phone).trim().slice(0, 40) : null;
    const email = body.email ? String(body.email).trim().slice(0, 160) : null;
    const message = String(body.message ?? "").trim().slice(0, 2000);
    if (!guestName || !message) return NextResponse.json({ error: "Please provide your name and a message." }, { status: 400 });
    const supabase = getSupabaseServerClient();
    const ref = "MRE-" + Math.floor(5000 + Math.random() * 4000);
    const { data, error } = await supabase
      .from("safari_inquiries")
      .insert({ ref_code: ref, guest_name: guestName, phone, email, message, status: "New" })
      .select()
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    void notifyN8nWebhook({
      event: "inquiry.created",
      brand: "Mara & Rift Expeditions",
      ref_code: data.ref_code,
      summary: data.ref_code + " | " + guestName + " | custom inquiry",
      whatsappText: "Custom safari inquiry " + data.ref_code + " from " + guestName,
      data: data as Record<string, unknown>,
      timestamp: new Date().toISOString(),
    });
    return NextResponse.json({ inquiry: data }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to save inquiry" }, { status: 500 });
  }
}
