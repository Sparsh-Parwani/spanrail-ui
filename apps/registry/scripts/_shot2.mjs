import { chromium } from "@playwright/test";
const [base, out] = process.argv.slice(2);
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl"] });
const log = [];
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
const p = await ctx.newPage();
p.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") log.push(m.text().slice(0, 200)); });
p.on("pageerror", (e) => log.push("PAGEERR " + e.message.slice(0, 200)));
await p.goto(base + "/?gl=any", { waitUntil: "networkidle" });
await p.waitForTimeout(2500);
const shot = async (name) => { await p.waitForTimeout(1600); await p.screenshot({ path: out + "/" + name + ".png" }); };
await shot("s0-hero");
await p.mouse.move(1000, 300);
await p.evaluate(() => window.scrollTo(0, 500)); await shot("s1-hero-leaving");
const geo = await p.evaluate(() => { const s = document.getElementById("cue-sheet"); const r = s.getBoundingClientRect(); return { top: r.top + scrollY, h: r.height, vh: innerHeight, tag: s.tagName }; });
for (const [name, f] of [["c0", 0.5], ["c0to1", 1.05], ["c3", 3.5], ["c7", 7.5]]) {
  const y = geo.top - 56 + (f / 8) * (geo.h - geo.vh + 56);
  await p.evaluate((yy) => window.scrollTo(0, yy), y);
  await shot("s2-" + name);
}
await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await shot("s3-end");
const gl = await p.evaluate(() => { const c = document.querySelector("canvas"); return { has: !!c, w: c?.width, h: c?.height, op: c && getComputedStyle(c).opacity }; });
await b.close();
console.log(JSON.stringify({ geo, gl, log: log.slice(0, 8) }));
