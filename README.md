# Mara & Rift Expeditions — Safari, Boutique Hotel & Travel Flagship Template

Premium Kenyan safari & coast template by **Origin Technologies**.

- Live: deployed on Vercel (Origin Technologies team)
- Stack: Next.js 15, React 19, Tailwind CSS 4, Three.js, Supabase, n8n

## Pages
- `/` — cinematic hero with Expedition Quick-Start Bar, curated circuits (Resident KSh / International USD toggle + day-by-day drawer), interactive 3D Kenya safari circuit relief map, dual-currency quote builder, bush-to-beach coast chapter, booking desk, AI Safari Trip Planner (header + footer).
- `/admin` — Expeditions & Bookings Desk: KPIs, status updates, search/filter, mobile cards, CSV export.

## API
- `GET/POST /api/bookings`, `PATCH/DELETE /api/bookings/[id]`
- `POST /api/inquiries`
- `POST /api/concierge` (uses `GEMINI_API_KEY` when set, otherwise a structured planner)

## Environment
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
N8N_SAFARI_WEBHOOK_URL=   # optional, non-blocking
GEMINI_API_KEY=           # optional
```

## Supabase tables
`public.safari_bookings`, `public.safari_inquiries` (RLS enabled, seeded demo bookings).

## n8n
Import `n8n/safari-booking-workflow.json`, copy the production webhook URL into `N8N_SAFARI_WEBHOOK_URL`, and connect your Gmail credential on the owner-alert node.
