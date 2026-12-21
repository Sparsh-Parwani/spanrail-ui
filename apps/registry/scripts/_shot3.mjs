import { chromium } from "@playwright/test";
const [base, out] = process.argv.slice(2);
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl"] });
const res = {};
async function run(tag, ctxOpts, steps) {
  const ctx = await b.newContext(ctxOpts);
  const p = await ctx.newPage();
  const errs = [];
  p.on("pageerror", (e) => errs.push("PAGEERR " + e.message.slice(0, 160)));
  p.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 160)); });
  await p.goto(base + "/?gl=any", { waitUntil: "networkidle" });
  await p.waitForTimeout(2500);
  const shot = async (n) => { await p.waitForTimeout(1500); await p.screenshot({ path: out + "/" + tag + "-" + n + ".png" }); };
  await steps(p, shot);
  res[tag] = errs.slice(0, 4);
  await ctx.close();
}
const storyY = async (p, f) => p.evaluate((f) => { const s = document.getElementById("cue-sheet"); const r = s.getBoundingClientRect(); const top = r.top + scrollY; return top - 56 + (f / 8) * (r.height - innerHeight + 56); }, f);
await run("d", { viewport: { width: 1440, height: 900 } }, async (p, shot) => {
  await shot("hero");
  await p.mouse.move(1000, 300);
  await p.evaluate(() => scrollTo(0, 420)); await shot("fly");
  for (const [n, f] of [["c0", 0.5], ["flight", 1.0], ["c4", 4.5], ["c7", 7.5]]) { await p.evaluate((y) => scrollTo(0, y), await storyY(p, f)); await shot(n); }
});
await run("m", { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, async (p, shot) => {
  await shot("hero");
  await p.evaluate(() => scrollTo(0, 1100)); await shot("list");
  await p.evaluate(() => scrollTo(0, 1900)); await shot("list2");
});
await run("r", { viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" }, async (p, shot) => {
  await shot("hero");
  await p.evaluate(() => scrollTo(0, 1500)); await shot("list");
});
await b.close();
console.log(JSON.stringify(res));
