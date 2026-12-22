"use client";

import React, { useEffect, useRef, useState } from "react";
import { X, Send, ArrowUpRight, Compass } from "lucide-react";
import type { PlannerAction } from "@/app/api/concierge/route";

interface ChatMessage {
  role: "assistant" | "user";
  text: string;
  actions?: PlannerAction[];
}

const QUICK_PROMPTS = [
  "Best safari in August for 2?",
  "Compare resident KSh vs international rates for the Mara",
  "Honeymoon bush-to-beach in January, 6 nights",
  "What are the park fees and Wilson flight times?",
];

export default function AiConcierge({
  open,
  onOpenChange,
  onAction,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAction: (action: PlannerAction) => void;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "Karibu. I'm your Safari Trip Planner — tell me your travel month, party size or dream landscape, and I'll recommend a circuit, compare Kenya resident and international rates, and pre-fill your quote.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, open, loading]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenChange(false);
    };
    window.addEventListener("keydown", onKey);
    const t = window.setTimeout(() => inputRef.current?.focus(), 250);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(t);
    };
  }, [open, onOpenChange]);

  const send = async (text: string) => {
    const msg = text.trim();
    if (!msg || loading) return;
    setMessages((m) => [...m, { role: "user", text: msg }]);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/concierge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg }),
      });
      const json = await res.json();
      setMessages((m) => [...m, { role: "assistant", text: json.reply || "Let me connect you with our expedition desk on WhatsApp.", actions: json.actions }]);
    } catch {
      setMessages((m) => [...m, { role: "assistant", text: "Our planner is briefly offline. Please WhatsApp our concierge and we'll reply shortly." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      aria-hidden={!open}
      className={"fixed inset-0 z-[70] transition-opacity duration-500 " + (open ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0")}
    >
      <button type="button" aria-label="Close Safari Planner" onClick={() => onOpenChange(false)} className="absolute inset-0 bg-[#16120E]/55 backdrop-blur-[2px]" tabIndex={open ? 0 : -1} />
      <aside
        role="dialog"
        aria-label="AI Safari Trip Planner"
        className={"absolute right-0 top-0 flex h-full w-full flex-col bg-[#F7F2E8] text-[#16120E] shadow-2xl transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:w-[440px] sm:border-l sm:border-[#16120E]/15 " + (open ? "translate-x-0" : "translate-x-full")}
      >
        <div className="flex items-center justify-between border-b border-[#F7F2E8]/15 bg-[#16120E] px-5 py-4 text-[#F7F2E8]">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#C59B5F]/60 text-[#C59B5F]">
              <Compass className="h-4 w-4" />
            </span>
            <div>
              <p className="font-serif text-xl leading-none">Safari Trip Planner</p>
              <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.22em] text-[#C59B5F]">Mara &amp; Rift · AI Expedition Desk</p>
            </div>
          </div>
          <button type="button" onClick={() => onOpenChange(false)} aria-label="Close" className="p-2 text-[#F7F2E8]/70 hover:text-[#C59B5F]">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
          {messages.map((m, i) => (
            <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
              <div className={"max-w-[88%] " + (m.role === "user" ? "" : "")}>
                <div
                  className={
                    "px-4 py-3 text-[13.5px] leading-relaxed " +
                    (m.role === "user" ? "bg-[#16120E] text-[#F7F2E8]" : "border border-[#16120E]/12 bg-white/60 text-[#16120E]")
                  }
                >
                  {m.text}
                </div>
                {m.actions && m.actions.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {m.actions.map((a, j) => (
                      <button
                        key={j}
                        type="button"
                        onClick={() => onAction(a)}
                        className="inline-flex items-center gap-1.5 border border-[#A44A2D]/50 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#A44A2D] transition-colors hover:bg-[#A44A2D] hover:text-[#F7F2E8]"
                      >
                        {a.label}
                        <ArrowUpRight className="h-3 w-3" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          {loading && <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#6B5E50] animate-soft-pulse">Plotting your route…</p>}
        </div>

        <div className="border-t border-[#16120E]/12 px-5 pb-2 pt-3">
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-2">
            {QUICK_PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => send(p)}
                className="shrink-0 border border-[#16120E]/15 px-3 py-1.5 text-[11px] text-[#16120E]/75 transition-colors hover:border-[#C59B5F] hover:text-[#16120E]"
              >
                {p}
              </button>
            ))}
          </div>
        </div>
        <form
          className="flex items-center gap-2 border-t border-[#16120E]/12 px-5 py-3"
          onSubmit={(e) => {
            e.preventDefault();
            void send(input);
          }}
        >
          <input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about seasons, rates, flights…"
            className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-[#6B5E50]/70"
          />
          <button type="submit" disabled={loading || !input.trim()} aria-label="Send" className="flex h-10 w-10 items-center justify-center bg-[#16120E] text-[#C59B5F] disabled:opacity-40">
            <Send className="h-4 w-4" />
          </button>
        </form>
      </aside>
    </div>
  );
}
