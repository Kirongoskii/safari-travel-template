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
      <button type="button" aria-label="Close Safari Planner" onClick={() => onOpenChange(false)} className="absolute inset-0 bg-[#2B3324]/55 backdrop-blur-[2px]" tabIndex={open ? 0 : -1} />
      <aside
        role="dialog"
        aria-label="Safari trip planner"
        className={"absolute right-0 top-0 flex h-full w-full flex-col bg-[#F6F3EA] text-[#2B3324] shadow-2xl transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:w-[440px] sm:border-l sm:border-[#2B3324]/15 " + (open ? "translate-x-0" : "translate-x-full")}
      >
        <div className="flex items-center justify-between border-b border-[#F6F3EA]/15 bg-[#2B3324] px-5 py-4 text-[#F6F3EA]">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D9C9A3]/60 text-[#D9C9A3]">
              <Compass className="h-4 w-4" />
            </span>
            <div>
              <p className="font-serif text-xl leading-none">Trip planner</p>
              <p className="mt-1 font-mono text-[13px] text-[#D9C9A3] font-medium">Mara &amp; Rift Expeditions</p>
            </div>
          </div>
          <button type="button" onClick={() => onOpenChange(false)} aria-label="Close" className="p-2 text-[#F6F3EA]/70 hover:text-[#D9C9A3]">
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
                    (m.role === "user" ? "bg-[#2B3324] text-[#F6F3EA]" : "border border-[#2B3324]/12 bg-white/60 text-[#2B3324]")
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
                        className="inline-flex items-center gap-1.5 border border-[#A44A2D]/50 px-3 py-1.5 font-mono text-[13px] text-[#A44A2D] transition-colors hover:bg-[#A44A2D] hover:text-[#F6F3EA] font-medium"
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
          {loading && <p className="font-mono text-[13px] text-[#5B6250] animate-soft-pulse font-medium">Plotting your route…</p>}
        </div>

        <div className="border-t border-[#2B3324]/12 px-5 pb-2 pt-3">
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-2">
            {QUICK_PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => send(p)}
                className="shrink-0 border border-[#2B3324]/15 px-3 py-1.5 text-[11px] text-[#2B3324]/75 transition-colors hover:border-[#D9C9A3] hover:text-[#2B3324]"
              >
                {p}
              </button>
            ))}
          </div>
        </div>
        <form
          className="flex items-center gap-2 border-t border-[#2B3324]/12 px-5 py-3"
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
            className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-[#5B6250]/70"
          />
          <button type="submit" disabled={loading || !input.trim()} aria-label="Send" className="flex h-10 w-10 items-center justify-center bg-[#2B3324] text-[#D9C9A3] disabled:opacity-40">
            <Send className="h-4 w-4" />
          </button>
        </form>
      </aside>
    </div>
  );
}
