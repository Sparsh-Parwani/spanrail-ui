"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { CodeBlock } from "@/components/code-block";
import { CueRunner } from "@/components/cue-runner";
import { Lamp } from "@/components/lamp";
import { sceneState } from "@/components/scene/scene-store";
import { ClientDemo } from "@/demos/client-demo";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export interface Cue {
  name: string;
  title: string;
  purpose: string;
  install: string;
}

// The pinned stage needs room and motion. Everything else gets the plain, fully readable cue list.
const STAGE = "(min-width: 1024px) and (min-height: 640px) and (prefers-reduced-motion: no-preference)";
const subscribe = (cb: () => void) => {
  const m = matchMedia(STAGE);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};
const useStage = () => useSyncExternalStore(subscribe, () => matchMedia(STAGE).matches, () => false);

const pad = (i: number) => String(i + 1).padStart(2, "0");

export function ShowStory({ cues }: { cues: Cue[] }) {
  const stage = useStage();
  return stage ? <PinnedStage cues={cues} /> : <CueList cues={cues} />;
}

/** Narrow, short or reduced-motion screens: the readable list. The camera still follows the scroll. */
function CueList({ cues }: { cues: Cue[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    sceneState.stage = false;
  }, []);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const st = ScrollTrigger.create({
          trigger: ref.current,
          start: "top bottom",
          end: "bottom top",
          scrub: true,
          onUpdate: (self) => {
            sceneState.cam = -0.5 + self.progress * cues.length;
          },
        });
        return () => {
          st.kill();
          sceneState.cam = -0.5;
        };
      });
    },
    { scope: ref },
  );
  return (
    <div ref={ref} id="cue-sheet" className="mx-auto max-w-7xl scroll-mt-16">
      <CueRunner>
        <ol className="bg-canvas/95 px-4">
          {cues.map((c, i) => (
            <li key={c.name} data-cue className="cue-row relative grid grid-cols-[2.5rem_1fr] items-start gap-x-4 gap-y-2 py-5 sm:grid-cols-[3.5rem_1fr_auto]">
              <span data-rule aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-px h-px origin-left bg-brand" />
              <span className="font-mono text-2xl font-semibold leading-none text-ink-muted">{pad(i)}</span>
              <div className="min-w-0 space-y-1">
                <h3 className="text-xl font-semibold">
                  <Link href={`/components/${c.name}`} className="cue-link hover:text-brand-text">
                    {c.title}
                  </Link>
                </h3>
                <p className="max-w-2xl text-[14px] text-ink-secondary">{c.purpose}</p>
                <code className="block [overflow-wrap:anywhere] font-mono text-[12px] text-ink-muted">{c.install}</code>
              </div>
              <Lamp state="go" className="col-start-2 sm:col-start-3 sm:row-start-1" />
            </li>
          ))}
        </ol>
      </CueRunner>
    </div>
  );
}

/**
 * The story. The section is n screens tall and a sticky stage rides along while the page scrolls natively
 * (no scroll hijacking). Scroll progress picks the cue, moves the 3D camera, and swaps in that cue's live component.
 */
function PinnedStage({ cues }: { cues: Cue[] }) {
  const n = cues.length;
  const section = useRef<HTMLElement>(null);
  const left = useRef<HTMLDivElement>(null);
  const right = useRef<HTMLDivElement>(null);
  const trigger = useRef<ScrollTrigger | null>(null);
  const bar = useRef<HTMLDivElement>(null);
  const activeRef = useRef(0);
  const first = useRef(true);
  const [active, setActive] = useState(0);
  const [called, setCalled] = useState(false);

  useGSAP(
    () => {
      const st = ScrollTrigger.create({
        trigger: section.current,
        start: "top top+=56",
        end: "bottom bottom",
        scrub: true,
        onUpdate: (self) => {
          // Hold on each gate, then fly through it. The cue changes at the moment the camera crosses the ring.
          const f = self.progress * n - 0.5;
          const i0 = Math.floor(f);
          const x = Math.min(1, Math.max(0, ((f - i0) - 0.3) / 0.4));
          const cam = i0 + x * x * (3 - 2 * x);
          sceneState.cam = cam;
          const a = Math.min(n - 1, Math.max(0, Math.floor(cam + 0.32)));
          if (a !== activeRef.current) {
            activeRef.current = a;
            sceneState.flash = 1;
            setActive(a);
          }
          if (bar.current) bar.current.style.transform = `scaleY(${self.progress})`;
          const c = cam - a > 0.1;
          setCalled((prev) => (prev === c ? prev : c));
        },
      });
      trigger.current = st;
      ScrollTrigger.refresh();
      // Webfonts change line heights; re-measure once they land so the jump buttons seek to the right cue.
      void document.fonts?.ready.then(() => ScrollTrigger.refresh());
      return () => {
        st.kill();
        trigger.current = null;
        sceneState.cam = -0.5;
      };
    },
    { dependencies: [n] },
  );

  // Tell the scene where the demo panel is so the active gate can ring it.
  useEffect(() => {
    sceneState.stage = true;
    const el = right.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const textRight = left.current?.getBoundingClientRect().right ?? 0;
      sceneState.panelX = (cx / innerWidth) * 2 - 1;
      sceneState.panelY = -56 / innerHeight;
      // Big enough to frame the panel, small enough that the ticks (1.2x the ring) stay clear of the text column.
      sceneState.panelDia = Math.min(innerHeight * 0.96, Math.hypot(r.width, Math.min(r.height, innerHeight - 96)) * 0.94, (2 * (cx - textRight - 8)) / 1.2);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      removeEventListener("resize", measure);
      sceneState.stage = false;
      sceneState.panelDia = 0;
    };
  }, []);

  // Swap-in motion when the cue changes. Transform and opacity only.
  useGSAP(
    () => {
      if (first.current) {
        first.current = false;
        return;
      }
      gsap.fromTo([left.current, right.current], { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: "power3.out", stagger: 0.08, clearProps: "transform,opacity" });
    },
    { dependencies: [active] },
  );

  const jump = (i: number) => {
    const st = trigger.current;
    if (!st) return;
    window.scrollTo({ top: st.start + ((i + 0.55) / n) * (st.end - st.start), behavior: "smooth" });
  };

  const cue = cues[active]!;
  return (
    <section ref={section} id="cue-sheet" aria-label="The cue sheet" className="relative" style={{ height: `${n * 100}dvh` }}>
      <div className="sticky top-14 flex h-[calc(100dvh-3.5rem)] items-center">
        <div aria-hidden="true" className="absolute inset-y-6 left-2 w-px bg-line">
          <div ref={bar} className="h-full w-px origin-top bg-brand" style={{ transform: "scaleY(0)" }} />
        </div>
        <div className="mx-auto grid w-full max-w-7xl grid-cols-[minmax(0,25rem)_minmax(0,1fr)] gap-10 px-4">
          <div ref={left} className="flex min-w-0 flex-col gap-4 self-center py-5">
            <div className="flex items-end justify-between gap-3">
              <span aria-hidden="true" className={`font-display text-[clamp(5rem,16vh,9rem)] font-extrabold leading-[0.8] ${called ? "text-brand-text" : "text-ink-muted"}`}>
                {pad(active)}
              </span>
              <Lamp state={called ? "go" : "standby"} />
            </div>
            <p className="font-mono text-[13px] text-ink-secondary">
              Cue {pad(active)} of {pad(n - 1)}
            </p>
            <h3 className="font-display text-5xl font-extrabold uppercase leading-[0.9] tracking-tight">{cue.title}</h3>
            <p className="text-ink-secondary">{cue.purpose}</p>
            <CodeBlock wrap label="Install" code={cue.install} />
            <Link href={`/components/${cue.name}`} className="inline-flex min-h-11 items-center text-[14px] text-brand-text underline">
              Read the {cue.title} contract
            </Link>
            <nav aria-label="Jump to cue" className="flex flex-wrap gap-1">
              {cues.map((c, i) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => jump(i)}
                  aria-label={`Cue ${pad(i)}: ${c.title}`}
                  aria-current={i === active ? "step" : undefined}
                  className={`inline-flex size-11 items-center justify-center rounded-md border font-mono text-[13px] ${i === active ? "border-brand bg-brand text-brand-ink" : "border-control bg-subtle text-ink-primary hover:border-line-hover"}`}
                >
                  {pad(i)}
                </button>
              ))}
            </nav>
          </div>
          <div ref={right} className="mx-auto max-h-[calc(100dvh-6rem)] w-full min-w-0 max-w-[40rem] self-center overflow-y-auto rounded-lg bg-canvas p-5 ring-1 ring-line">
            <ClientDemo key={cue.name} name={cue.name} />
          </div>
        </div>
      </div>
    </section>
  );
}
