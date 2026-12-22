import { NextResponse } from "next/server";
import { getSupabaseServerClient, BOOKING_STATUSES, type BookingStatus } from "@/lib/supabase";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const status = String(body.status ?? "") as BookingStatus;
    if (!BOOKING_STATUSES.includes(status)) return NextResponse.json({ error: "Invalid booking status." }, { status: 400 });
    const supabase = getSupabaseServerClient();
    const { data, error } = await supabase.from("safari_bookings").update({ status }).eq("id", id).select().single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ booking: data });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to update booking" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const supabase = getSupabaseServerClient();
    const { error } = await supabase.from("safari_bookings").delete().eq("id", id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to delete booking" }, { status: 500 });
  }
}
