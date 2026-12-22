const { chromium } = require("/tmp/pw-qa/node_modules/playwright-core");
const path = require("path");
const BASE = "https://safari-travel-template-origin-technologies1.vercel.app";
const OUT = path.join(__dirname, "qa-screenshots");
const issues = [];
const log = [];
function attach(page, name) {
  page.on("console", (m) => { if (m.type() === "error") issues.push(name + " console: " + m.text()); });
  page.on("pageerror", (e) => issues.push(name + " pageerror: " + e.message));
  page.on("response", (r) => { if (r.status() >= 400) issues.push(name + " http " + r.status() + " " + r.url()); });
}
const ov = (pg) => pg.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
async function scrollThrough(p) {
  const H = await p.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < H; y += 350) { await p.evaluate((y) => window.scrollTo(0, y), y); await p.waitForTimeout(140); }
}
async function go(p, id, extra = 0) {
  await p.evaluate(([id, extra]) => { const el = document.getElementById(id); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 70 + extra); }, [id, extra]);
}
(async () => {
  const browser = await chromium.launch({ executablePath: "/usr/bin/google-chrome", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const d = await browser.newContext({ viewport: { width: 1024, height: 540 }, reducedMotion: "reduce" });
  const p = await d.newPage(); attach(p, "desktop");
  await p.goto(BASE + "/", { waitUntil: "networkidle", timeout: 90000 });
  await p.waitForTimeout(2500);
  await p.screenshot({ path: path.join(OUT, "final-desktop-hero.png") });
  log.push("desktop home overflow " + await ov(p));
  await scrollThrough(p);
  await go(p, "map", 190); await p.waitForTimeout(3500);
  await p.screenshot({ path: path.join(OUT, "final-desktop-3d.png") });
  // map -> quote sync: click Diani Coast in side list
  await p.getByRole("button", { name: /Diani Coast/ }).first().click();
  await p.waitForTimeout(1500);
  await p.screenshot({ path: path.join(OUT, "final-desktop-3d-diani.png") });
  await go(p, "quote", 420); await p.waitForTimeout(1500);
  await p.screenshot({ path: path.join(OUT, "final-desktop-quote.png") });
  // planner
  await p.getByRole("button", { name: /AI Safari Planner/ }).first().click();
  await p.waitForTimeout(800);
  await p.getByRole("button", { name: "Best safari in August for 2?" }).click();
  await p.waitForTimeout(2500);
  await p.screenshot({ path: path.join(OUT, "final-desktop-planner.png") });
  await p.keyboard.press("Escape");
  await go(p, "circuits", 520); await p.waitForTimeout(1500);
  await p.screenshot({ path: path.join(OUT, "final-desktop-circuits.png") });
  await p.getByRole("button", { name: "Day by Day" }).first().click(); await p.waitForTimeout(900);
  await p.screenshot({ path: path.join(OUT, "final-desktop-drawer.png") });
  await p.keyboard.press("Escape"); await p.waitForTimeout(500); await p.screenshot({ path: path.join(OUT, "final-desktop-drawer-closed.png") });
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(1500);
  await p.screenshot({ path: path.join(OUT, "final-desktop-footer.png") });
  log.push("floating fixed buttons: " + await p.evaluate(() => [...document.querySelectorAll("button,a")].filter(e => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return s.position === "fixed" && r.bottom > innerHeight - 120 && r.right > innerWidth - 120 && r.width > 0 && !e.closest("[aria-hidden=true]"); }).length));

  // E2E booking through the UI form
  await go(p, "book"); await p.waitForTimeout(800);
  await p.fill('input[placeholder="Amina Odhiambo"]', "QA Test Guest");
  await p.fill('input[placeholder="+254 7…"]', "+254 700 000 001");
  await p.fill('input[placeholder="you@example.com"]', "qa@example.com");
  await p.getByRole("button", { name: /Send Booking Request/ }).click();
  await p.waitForSelector("text=Expedition request received", { timeout: 20000 });
  const ref = (await p.locator("text=/^MRE-\\d{4}$/").first().textContent()).trim();
  log.push("booking ref " + ref);
  await p.waitForTimeout(600);
  await p.getByText("Expedition request received").scrollIntoViewIfNeeded(); await p.waitForTimeout(600); await p.screenshot({ path: path.join(OUT, "final-desktop-booking-success.png") });

  const d2 = await browser.newContext({ viewport: { width: 1024, height: 540 } });
  const m3 = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, deviceScaleFactor: 2 });
  const a = await d.newPage(); attach(a, "admin");
  await a.goto(BASE + "/admin", { waitUntil: "networkidle", timeout: 90000 });
  await a.locator("text=" + ref).locator("visible=true").first().waitFor({ timeout: 20000 });
  log.push("admin shows new booking: true");
  log.push("admin overflow " + await ov(a));
  await a.screenshot({ path: path.join(OUT, "final-desktop-admin.png") });
  await a.screenshot({ path: path.join(OUT, "final-desktop-admin-full.png"), fullPage: true });
  // status update
  const row = a.locator("tr", { hasText: ref }).locator("visible=true").first();
  await row.locator("select").selectOption("Quoted");
  await a.waitForTimeout(1500);
  log.push("status after update: " + await row.locator("select").inputValue());
  await d.close();

  const m = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, reducedMotion: "reduce" });
  const mp = await m.newPage(); attach(mp, "mobile");
  await mp.goto(BASE + "/", { waitUntil: "networkidle", timeout: 90000 });
  await mp.waitForTimeout(2500);
  log.push("mobile home overflow " + await ov(mp));
  await mp.screenshot({ path: path.join(OUT, "final-mobile-hero.png") });
  await scrollThrough(mp);
  for (const id of ["circuits", "map", "quote", "book"]) {
    await go(mp, id, id === "map" ? 0 : 0); await mp.waitForTimeout(id === "map" ? 3500 : 1500);
    await mp.screenshot({ path: path.join(OUT, "final-mobile-" + id + ".png") });
    log.push("mobile " + id + " overflow " + await ov(mp));
  }
  await mp.getByRole("button", { name: "Open menu" }).click(); await mp.waitForTimeout(800);
  await mp.screenshot({ path: path.join(OUT, "final-mobile-menu.png") });
  const ma = await m.newPage(); attach(ma, "mobile-admin");
  await ma.goto(BASE + "/admin", { waitUntil: "networkidle", timeout: 90000 });
  await ma.waitForTimeout(1500);
  log.push("mobile admin overflow " + await ov(ma));
  await ma.screenshot({ path: path.join(OUT, "final-mobile-admin.png") });
  await m.close();
  await browser.close();

  // cleanup
  const list = await (await fetch(BASE + "/api/bookings")).json();
  const b = list.bookings.find((x) => x.ref_code === ref);
  if (b) {
    const del = await fetch(BASE + "/api/bookings/" + b.id, { method: "DELETE" });
    log.push("cleanup delete status " + del.status);
  }
  const after = await (await fetch(BASE + "/api/bookings")).json();
  log.push("bookings after cleanup " + after.bookings.length + " remaining test rows: " + after.bookings.filter((x) => x.guest_name === "QA Test Guest").length);
  const a2 = await d2.newPage(); attach(a2, "admin-clean");
  await a2.goto(BASE + "/admin", { waitUntil: "networkidle", timeout: 90000 }); await a2.waitForTimeout(1500);
  await a2.screenshot({ path: path.join(OUT, "final-desktop-admin.png") });
  const m2 = await m3.newPage(); attach(m2, "mobile-admin-clean");
  await m2.goto(BASE + "/admin", { waitUntil: "networkidle", timeout: 90000 }); await m2.waitForTimeout(1500);
  await m2.screenshot({ path: path.join(OUT, "final-mobile-admin.png") });
  await d2.close(); await m3.close();
  console.log(log.join("\n"));
  console.log("ISSUES", JSON.stringify(issues, null, 1));
})();
