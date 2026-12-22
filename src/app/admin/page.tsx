"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, RefreshCw, Search, Compass } from "lucide-react";
import { formatKsh, formatUsd } from "@/data/circuits";
import type { BookingRecord, BookingStatus, InquiryRecord } from "@/lib/supabase";

const STATUSES: BookingStatus[] = ["Inquiry", "Quoted", "Deposit Paid", "Confirmed", "Completed", "Cancelled"];

const STATUS_STYLE: Record<BookingStatus, string> = {
  Inquiry: "border-[#6B5E50]/40 text-[#6B5E50]",
  Quoted: "border-[#C59B5F] text-[#8A6634] bg-[#C59B5F]/10",
  "Deposit Paid": "border-[#A44A2D]/60 text-[#A44A2D] bg-[#A44A2D]/8",
  Confirmed: "border-[#16120E] bg-[#16120E] text-[#C59B5F]",
  Completed: "border-[#3F523B]/60 text-[#3F523B] bg-[#3F523B]/8",
  Cancelled: "border-[#16120E]/20 text-[#16120E]/40 line-through",
};

function downloadCsv(filename: string, rows: Record<string, unknown>[]) {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const lines = [
    headers.join(","),
    ...rows.map((r) =>
      headers
        .map((h) => {
          const v = r[h];
          const str = typeof v === "object" && v !== null ? JSON.stringify(v) : String(v ?? "");
          return '"' + str.replace(/"/g, '""') + '"';
        })
        .join(",")
    ),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function fmtDate(s: string | null) {
  if (!s) return "—";
  const d = new Date(s.length === 10 ? s + "T00:00:00" : s);
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export default function AdminPage() {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<"All" | BookingStatus>("All");
  const [query, setQuery] = useState("");
  const [updating, setUpdating] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/bookings", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load");
      setBookings(json.bookings ?? []);
      setInquiries(json.inquiries ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const updateStatus = async (id: string, next: BookingStatus) => {
    setUpdating(id);
    try {
      const res = await fetch("/api/bookings/" + id, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Update failed");
      setBookings((b) => b.map((x) => (x.id === id ? { ...x, status: next } : x)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed");
    } finally {
      setUpdating(null);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bookings.filter((b) => {
      if (status !== "All" && b.status !== status) return false;
      if (!q) return true;
      return [b.ref_code, b.guest_name, b.circuit, b.email ?? "", b.phone, b.traveler_tier].some((v) => v.toLowerCase().includes(q));
    });
  }, [bookings, status, query]);

  const kpis = useMemo(() => {
    const active = bookings.filter((b) => b.status !== "Cancelled");
    const confirmedGuests = bookings.filter((b) => b.status === "Confirmed" || b.status === "Completed" || b.status === "Deposit Paid").reduce((s, b) => s + Number(b.guests), 0);
    const revenue = active.reduce((s, b) => s + Number(b.estimated_ksh || 0), 0);
    const revenueUsd = active.reduce((s, b) => s + Number(b.estimated_usd || 0), 0);
    return { total: bookings.length, confirmedGuests, revenue, revenueUsd, inquiries: inquiries.length + bookings.filter((b) => b.status === "Inquiry").length };
  }, [bookings, inquiries]);

  const StatusSelect = ({ b }: { b: BookingRecord }) => (
    <select
      aria-label={"Status for " + b.ref_code}
      value={b.status}
      disabled={updating === b.id}
      onChange={(e) => updateStatus(b.id, e.target.value as BookingStatus)}
      className={"max-w-full border px-1.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] outline-none " + STATUS_STYLE[b.status]}
    >
      {STATUSES.map((s) => (
        <option key={s} value={s} className="bg-white text-[#16120E]">
          {s}
        </option>
      ))}
    </select>
  );

  return (
    <main className="min-h-screen bg-[#F7F2E8] text-[#16120E]">
      <header className="border-b border-[#F7F2E8]/10 bg-[#16120E] text-[#F7F2E8]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-5 py-5 md:px-10">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex h-9 w-9 items-center justify-center border border-[#F7F2E8]/20 hover:border-[#C59B5F]" aria-label="Back to site">
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <p className="flex items-center gap-2 font-mono text-[9.5px] uppercase tracking-[0.26em] text-[#C59B5F]">
                <Compass className="h-3 w-3" /> Mara &amp; Rift Expeditions
              </p>
              <h1 className="mt-1 font-serif text-[28px] leading-none md:text-[36px]">Expeditions &amp; Bookings Desk</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => load()} className="inline-flex items-center gap-2 border border-[#F7F2E8]/25 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.18em] hover:border-[#C59B5F]">
              <RefreshCw className={"h-3.5 w-3.5 " + (loading ? "animate-spin" : "")} /> Refresh
            </button>
            <button
              type="button"
              onClick={() => downloadCsv("mara-rift-bookings.csv", filtered as unknown as Record<string, unknown>[])}
              className="inline-flex items-center gap-2 bg-[#C59B5F] px-3 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#16120E] hover:bg-[#DDBB86]"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1440px] px-5 py-8 md:px-10">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          {[
            ["Total Bookings", String(kpis.total), "All expedition requests"],
            ["Confirmed Guests", String(kpis.confirmedGuests), "Deposit paid, confirmed & completed"],
            ["Projected Revenue", formatKsh(kpis.revenue), "≈ " + formatUsd(kpis.revenueUsd) + " · excl. cancelled"],
            ["Custom Inquiries", String(kpis.inquiries), inquiries.length + " bespoke briefs + open inquiries"],
          ].map(([l, v, s], i) => (
            <div key={l} className={"min-w-0 border p-4 md:p-5 " + (i === 2 ? "border-[#16120E] bg-[#16120E] text-[#F7F2E8]" : "border-[#16120E]/14 bg-white/50")}>
              <p className={"font-mono text-[9px] uppercase tracking-[0.22em] " + (i === 2 ? "text-[#C59B5F]" : "text-[#6B5E50]")}>{l}</p>
              <p className={"mt-2 break-words font-serif text-[26px] leading-none tabular-nums sm:text-[32px] md:text-[40px] " + (i === 2 ? "text-[#DDBB86]" : "")}>{v}</p>
              <p className={"mt-2 text-[11px] " + (i === 2 ? "text-[#F7F2E8]/55" : "text-[#6B5E50]")}>{s}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-col gap-3 border-b border-[#16120E]/14 pb-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
            {(["All", ...STATUSES] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatus(s)}
                className={"shrink-0 border px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] transition-colors " + (status === s ? "border-[#16120E] bg-[#16120E] text-[#C59B5F]" : "border-[#16120E]/15 text-[#16120E]/70 hover:border-[#C59B5F]")}
              >
                {s}
                <span className="ml-1.5 opacity-60">{s === "All" ? bookings.length : bookings.filter((b) => b.status === s).length}</span>
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 border border-[#16120E]/15 bg-white/60 px-3 py-2 xl:w-[320px]">
            <Search className="h-3.5 w-3.5 text-[#6B5E50]" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search ref, guest, circuit…" className="w-full bg-transparent text-[13px] outline-none" />
          </label>
        </div>

        {error && <p className="mt-4 border border-[#A44A2D]/40 bg-[#A44A2D]/5 px-3 py-3 text-[13px] text-[#A44A2D]">{error}</p>}

        {/* Mobile cards */}
        <div className="mt-4 space-y-3 md:hidden">
          {filtered.map((b) => (
            <article key={b.id} className="border border-[#16120E]/14 bg-white/60 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-mono text-[11px] tracking-[0.14em] text-[#A44A2D]">{b.ref_code}</p>
                  <p className="mt-0.5 font-serif text-[22px] leading-tight">{b.guest_name}</p>
                  <p className="text-[12.5px] text-[#6B5E50]">{b.circuit}</p>
                </div>
                <StatusSelect b={b} />
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-[#16120E]/10 pt-3 font-mono text-[11px] tabular-nums">
                <div><dt className="text-[9px] uppercase tracking-[0.16em] text-[#6B5E50]">Travel</dt><dd>{fmtDate(b.travel_date)}</dd></div>
                <div><dt className="text-[9px] uppercase tracking-[0.16em] text-[#6B5E50]">Party</dt><dd>{b.guests} guests · {b.nights} nts</dd></div>
                <div><dt className="text-[9px] uppercase tracking-[0.16em] text-[#6B5E50]">Tier</dt><dd>{b.traveler_tier}</dd></div>
                <div><dt className="text-[9px] uppercase tracking-[0.16em] text-[#6B5E50]">Estimate</dt><dd>{b.traveler_tier === "Kenya Resident KSh" ? formatKsh(Number(b.estimated_ksh)) : formatUsd(Number(b.estimated_usd))}</dd></div>
              </dl>
              <p className="mt-2 text-[11.5px] text-[#6B5E50]">{b.phone}{b.email ? " · " + b.email : ""}</p>
            </article>
          ))}
          {!loading && filtered.length === 0 && <p className="py-8 text-center text-[13px] text-[#6B5E50]">No bookings match.</p>}
        </div>

        {/* Desktop table */}
        <div className="mt-5 hidden overflow-x-auto border border-[#16120E]/14 bg-white/50 md:block">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-[#16120E] font-mono text-[9.5px] uppercase tracking-[0.18em] text-[#C59B5F]">
              <tr>
                {["Ref", "Guest", "Circuit", "Tier", "Pax / Nts", "Travel", "Stay", "Estimate", "Status"].map((h) => (
                  <th key={h} className="whitespace-nowrap px-2 py-3 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#16120E]/10">
              {filtered.map((b) => (
                <tr key={b.id} className="align-top hover:bg-[#EFE7D8]/60">
                  <td className="whitespace-nowrap px-2 py-3 font-mono text-[12px] text-[#A44A2D]">{b.ref_code}</td>
                  <td className="px-2 py-3">
                    <p className="font-medium">{b.guest_name}</p>
                    <p className="text-[11px] text-[#6B5E50]">{b.phone}</p>
                  </td>
                  <td className="px-2 py-3">{b.circuit}</td>
                  <td className="whitespace-nowrap px-2 py-3 text-[12px]">{b.traveler_tier}</td>
                  <td className="whitespace-nowrap px-2 py-3 font-mono tabular-nums">{b.guests} / {b.nights}</td>
                  <td className="whitespace-nowrap px-2 py-3 font-mono text-[12px] tabular-nums">{fmtDate(b.travel_date)}</td>
                  <td className="px-2 py-3 text-[12px]">{b.accommodation_tier}{b.include_flights ? " · Flights" : ""}</td>
                  <td className="whitespace-nowrap px-2 py-3 font-mono text-[12px] tabular-nums">
                    <p>{formatKsh(Number(b.estimated_ksh))}</p>
                    <p className="text-[#6B5E50]">{formatUsd(Number(b.estimated_usd))}</p>
                  </td>
                  <td className="whitespace-nowrap px-2 py-3">
                    <StatusSelect b={b} />
                  </td>
                </tr>
              ))}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-[#6B5E50]">
                    No bookings match.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {inquiries.length > 0 && (
          <section className="mt-10">
            <h2 className="font-serif text-[28px]">Custom Itinerary Inquiries</h2>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {inquiries.map((q) => (
                <article key={q.id} className="border border-[#16120E]/14 bg-white/50 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-mono text-[11px] text-[#A44A2D]">{q.ref_code}</p>
                    <span className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-[#6B5E50]">{q.status} · {fmtDate(q.created_at)}</span>
                  </div>
                  <p className="mt-1 font-serif text-[20px]">{q.guest_name}</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-[#6B5E50]">{q.message}</p>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
