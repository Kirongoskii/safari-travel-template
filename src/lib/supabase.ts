import { createClient } from "@supabase/supabase-js";

export type BookingStatus = "Inquiry" | "Quoted" | "Deposit Paid" | "Confirmed" | "Completed" | "Cancelled";

export interface BookingRecord {
  id: string;
  ref_code: string;
  guest_name: string;
  email: string | null;
  phone: string;
  circuit: string;
  traveler_tier: string;
  guests: number;
  nights: number;
  travel_date: string | null;
  accommodation_tier: string;
  include_flights: boolean;
  estimated_ksh: number;
  estimated_usd: number;
  notes: string | null;
  status: BookingStatus;
  created_at: string;
}

export interface InquiryRecord {
  id: string;
  ref_code: string;
  guest_name: string;
  phone: string | null;
  email: string | null;
  message: string;
  status: string;
  created_at: string;
}

export const BOOKING_STATUSES: BookingStatus[] = ["Inquiry", "Quoted", "Deposit Paid", "Confirmed", "Completed", "Cancelled"];

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://kqktluyctqjbykssnegz.supabase.co";
const SUPABASE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "";

export function getSupabaseServerClient() {
  return createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
