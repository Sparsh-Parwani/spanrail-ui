import { chromium } from "@playwright/test";
const base = process.argv[2];
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const out = {};
const noGl = process.argv[3] === "nogl";
for (const [tag, opts] of [["desktop", { viewport: { width: 1440, height: 900 } }], ["phone-4g-slowcpu", { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true }]]) {
  const ctx = await b.newContext(opts);
  const p = await ctx.newPage();
  if (tag.startsWith("phone")) { const c = await ctx.newCDPSession(p); await c.send("Emulation.setCPUThrottlingRate", { rate: 4 }); await c.send("Network.enable"); await c.send("Network.emulateNetworkConditions", { offline: false, latency: 40, downloadThroughput: (9 * 1024 * 1024) / 8, uploadThroughput: (3 * 1024 * 1024) / 8 }); }
  if (noGl) await p.addInitScript(() => Object.defineProperty(navigator, "hardwareConcurrency", { value: 1 }));
  await p.addInitScript(() => {
    window.__m = { lcp: 0, cls: 0, long: 0, tbt: 0 };
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__m.cls += e.value; }).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) { window.__m.long++; window.__m.tbt += Math.max(0, e.duration - 50); } }).observe({ type: "longtask", buffered: true });
  });
  const urls = [];
  p.on("response", async (r) => { try { const h = r.headers(); urls.push({ u: r.url(), t: r.request().resourceType(), len: Number(h["content-length"] || 0), enc: h["content-encoding"] || "" }); } catch {} });
  await p.goto(base + "/?gl=any", { waitUntil: "load" });
  await p.waitForTimeout(3500);
  const m = await p.evaluate(() => window.__m);
  const res = await p.evaluate(() => performance.getEntriesByType("resource").filter((e) => e.initiatorType === "script" || e.name.endsWith(".js")).map((e) => ({ n: e.name.split("/").pop().slice(0, 28), d: e.encodedBodySize, f: e.startTime })));
  const total = res.reduce((a, e) => a + e.d, 0);
  const late = res.filter((e) => e.f > 1500).reduce((a, e) => a + e.d, 0);
  // frame timing in the live scene (software GL here, so only a relative number)
  const fps = await p.evaluate(() => new Promise((r) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 > 2000) r(Math.round((n / (performance.now() - t0)) * 1000)); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
  out[tag] = { lcpMs: Math.round(m.lcp), cls: +m.cls.toFixed(4), longTasks: m.long, tbtMs: Math.round(m.tbt), jsKB: Math.round(total / 1024), jsKBafter1500ms: Math.round(late / 1024), top: res.sort((a, b) => b.d - a.d).slice(0, 5).map((e) => e.n + ":" + Math.round(e.d / 1024) + "KB"), fps };
  await ctx.close();
}
await b.close();
console.log(JSON.stringify(out, null, 1));
