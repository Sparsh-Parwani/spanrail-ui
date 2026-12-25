"use client";

import { useEffect, useRef } from "react";
import { buildGate, HINGE, type GateNode } from "./gate-geometry";
import { useGate, type GatePhase } from "./gate-context";

// Colours of the Spanrail brain: amber nodes, ocean links, pale spark pulses; sage once open, crimson when held.
const LOOK: Record<GatePhase, { node: number[]; line: number[]; pulse: number[] }> = {
  waiting: { node: [242, 153, 74], line: [46, 168, 209], pulse: [255, 208, 153] },
  open: { node: [46, 168, 209], line: [130, 217, 110], pulse: [190, 240, 180] },
  held: { node: [235, 106, 106], line: [235, 106, 106], pulse: [242, 132, 132] },
};
const LABEL: Record<GatePhase, string> = { waiting: "closed", open: "open", held: "held shut" };
const CAMERA = 4.15;
const FOCAL = 1 / Math.tan((38 * Math.PI) / 360);
const OPEN_ANGLE = 1.75;
/** Cursor lens: its reach as a share of the gate's half height, how far it spreads the mesh, and how much the dots grow. */
const LENS_REACH = 0.62;
const LENS_SPREAD = 0.5;
const LENS_GROW = 1.15;

const damp = (from: number, to: number, rate: number, dt: number) => to + (from - to) * Math.exp(-rate * dt);
const rgb = (c: number[], a: number) => `rgb(${c[0]! | 0} ${c[1]! | 0} ${c[2]! | 0} / ${a})`;

/** A soft round dot, drawn once per colour and stamped for every node. */
function sprite(color: number[]) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const fill = g.createRadialGradient(32, 32, 1, 32, 32, 32);
  fill.addColorStop(0, rgb(color, 1));
  fill.addColorStop(0.3, rgb(color, 0.95));
  fill.addColorStop(0.6, rgb(color, 0.35));
  fill.addColorStop(1, rgb(color, 0));
  g.fillStyle = fill;
  g.fillRect(0, 0, 64, 64);
  return c;
}

/**
 * The hero object: the Spanrail brain's gold node-and-line look as a gate that opens when the call is approved.
 * Projected in 3D onto a 2D canvas, so it costs no WebGL context. The mesh swells under the cursor; drag to turn it.
 */
export function GoldGate({ className }: { className?: string }) {
  const { phase } = useGate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const phaseRef = useRef<GatePhase>(phase);
  const redraw = useRef<() => void>(() => {});

  useEffect(() => {
    phaseRef.current = phase;
    redraw.current();
  }, [phase]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const g = canvas?.getContext("2d");
    if (!canvas || !g) return;
    const phone = matchMedia("(max-width: 767px)").matches;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mesh = buildGate(phone ? 340 : 520);
    const sprites = { waiting: sprite(LOOK.waiting.node), open: sprite(LOOK.open.node), held: sprite(LOOK.held.node) };
    const pulses = { waiting: sprite(LOOK.waiting.pulse), open: sprite(LOOK.open.pulse), held: sprite(LOOK.held.pulse) };
    const xs = new Float32Array(mesh.nodes.length);
    const ys = new Float32Array(mesh.nodes.length);
    const ks = new Float32Array(mesh.nodes.length);
    const weight: Record<GatePhase, number> = { waiting: 1, open: 0, held: 0 };
    const line = [...LOOK.waiting.line];
    const near = new Float32Array(mesh.nodes.length);
    const drag = { on: false, x: 0, y: 0, yaw: 0, pitch: 0, velocity: 0 };
    const lens = { on: false, tx: 0, ty: 0, x: 0, y: 0, force: 0 };
    let width = 0;
    let height = 0;
    let open = 0;
    let clock = 0;
    let raf = 0;
    let last = 0;
    let visible = true;

    const draw = (dt: number) => {
      const current = phaseRef.current;
      const settle = still ? 1000 : 4;
      open = damp(open, current === "open" ? 1 : 0, still ? 1000 : 2.6, dt);
      for (const key of Object.keys(weight) as GatePhase[]) weight[key] = damp(weight[key], key === current ? 1 : 0, settle, dt);
      for (let i = 0; i < 3; i++) line[i] = damp(line[i]!, LOOK[current].line[i]!, settle, dt);
      if (!drag.on) {
        drag.yaw = damp(drag.yaw + drag.velocity * dt, 0, 0.9, dt);
        drag.velocity = damp(drag.velocity, 0, 4.5, dt);
        drag.pitch = damp(drag.pitch, 0, 2.2, dt);
      }
      if (lens.on && lens.force < 0.02) {
        lens.x = lens.tx;
        lens.y = lens.ty;
      }
      lens.x = damp(lens.x, lens.tx, still ? 1000 : 14, dt);
      lens.y = damp(lens.y, lens.ty, still ? 1000 : 14, dt);
      lens.force = damp(lens.force, lens.on ? 1 : 0, still ? 1000 : 7, dt);

      const yaw = (still ? -0.45 : -0.2 + Math.sin(clock * 0.32) * 0.42) + drag.yaw;
      const cy = Math.cos(yaw);
      const sy = Math.sin(yaw);
      const cp = Math.cos(0.1 + drag.pitch);
      const sp = Math.sin(0.1 + drag.pitch);
      const breath = still ? 1 : 1 + Math.sin(clock * 1.6) * 0.012;
      const ca = Math.cos(open * OPEN_ANGLE);
      const sa = Math.sin(open * OPEN_ANGLE);
      const half = (Math.min(width * 0.9, height) / 2) * 0.94;
      const reach = (half * LENS_REACH) ** 2;

      const place = (n: GateNode, i: number) => {
        let x = n.x;
        let z = n.z;
        if (n.part !== "frame") {
          // Each leaf swings away from the viewer around its own hinge.
          const side = n.part === "left" ? -1 : 1;
          const dx = x - side * HINGE;
          x = side * HINGE + dx * ca - z * side * sa;
          z = dx * side * sa + z * ca;
        }
        const wave = still ? 0 : Math.sin(clock * 1.6 + n.x * 2.4 + n.y * 2.1) * 0.012;
        const X = x * (breath + wave);
        const Y = (n.y - 0.1) * (breath + wave);
        const rx = X * cy + z * sy;
        const rz = -X * sy + z * cy;
        const ry = Y * cp - rz * sp;
        const k = FOCAL / (CAMERA - (Y * sp + rz * cp));
        const px = width / 2 + rx * k * half;
        const py = height / 2 - ry * k * half;
        const lx = px - lens.x;
        const ly = py - lens.y;
        const f = lens.force * Math.max(0, 1 - (lx * lx + ly * ly) / reach) ** 1.5;
        near[i] = f;
        xs[i] = px + lx * f * LENS_SPREAD;
        ys[i] = py + ly * f * LENS_SPREAD;
        ks[i] = k;
      };
      mesh.nodes.forEach(place);

      g.clearRect(0, 0, width, height);
      g.globalCompositeOperation = "lighter";
      g.globalAlpha = 1;
      g.lineWidth = 1;
      g.strokeStyle = rgb(line, 0.3);
      g.beginPath();
      for (const [a, b] of mesh.edges) {
        g.moveTo(xs[a]!, ys[a]!);
        g.lineTo(xs[b]!, ys[b]!);
      }
      g.stroke();
      if (lens.force > 0.02) {
        g.lineWidth = 1.5;
        g.strokeStyle = rgb(line, 0.75 * lens.force);
        g.beginPath();
        for (const [a, b] of mesh.edges) {
          if (near[a]! + near[b]! < 0.5) continue;
          g.moveTo(xs[a]!, ys[a]!);
          g.lineTo(xs[b]!, ys[b]!);
        }
        g.stroke();
      }

      const unit = half * 0.078;
      for (const key of Object.keys(weight) as GatePhase[]) {
        const w = weight[key];
        if (w < 0.02) continue;
        for (let i = 0; i < mesh.nodes.length; i++) {
          const d = ks[i]! * unit * (1 + near[i]! * LENS_GROW);
          g.globalAlpha = w * Math.min(1, Math.max(0.35, (ks[i]! - 0.45) * 2.4));
          g.drawImage(sprites[key], xs[i]! - d / 2, ys[i]! - d / 2, d, d);
        }
        g.globalAlpha = w;
        for (const [edge, speed, offset] of mesh.signals) {
          const [a, b] = mesh.edges[edge]!;
          const t = (clock * 0.45 * speed + offset) % 1;
          const d = unit * 1.3 * ks[a]! * (1 + near[a]! * LENS_GROW);
          g.drawImage(pulses[key], xs[a]! + (xs[b]! - xs[a]!) * t - d / 2, ys[a]! + (ys[b]! - ys[a]!) * t - d / 2, d, d);
        }
      }
    };

    const frame = (now: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      if (!still) clock += dt;
      draw(dt);
      if (!still) raf = requestAnimationFrame(frame);
      else last = 0;
    };
    const wake = () => {
      if (!raf && visible && !document.hidden && width) raf = requestAnimationFrame(frame);
    };

    const size = new ResizeObserver(() => {
      const ratio = Math.min(devicePixelRatio || 1, phone ? 1.25 : 1.5);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      wake();
    });
    const seen = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting;
      last = 0;
      wake();
    });
    const point = (e: PointerEvent) => {
      lens.on = true;
      lens.tx = e.offsetX;
      lens.ty = e.offsetY;
      wake();
    };
    const onLeave = () => {
      lens.on = false;
      wake();
    };
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      point(e);
      drag.on = true;
      drag.x = e.clientX;
      drag.y = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      point(e);
      if (!drag.on) return;
      const dx = e.clientX - drag.x;
      drag.x = e.clientX;
      drag.yaw += dx * 0.009;
      drag.velocity = dx * 0.15;
      drag.pitch = Math.max(-0.6, Math.min(0.6, drag.pitch + (e.clientY - drag.y) * 0.008));
      drag.y = e.clientY;
      wake();
    };
    const onUp = (e: PointerEvent) => {
      drag.on = false;
      // A finger leaves no cursor behind.
      if (e.pointerType !== "mouse") onLeave();
    };

    // Starts after idle so building the mesh never competes with first paint.
    const start = () => {
      size.observe(canvas);
      seen.observe(canvas);
    };
    const idle = "requestIdleCallback" in window;
    const handle = idle ? window.requestIdleCallback(start, { timeout: 600 }) : window.setTimeout(start, 200);
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("pointerleave", onLeave);
    document.addEventListener("visibilitychange", wake);
    redraw.current = wake;

    return () => {
      if (idle) window.cancelIdleCallback(handle);
      else clearTimeout(handle);
      cancelAnimationFrame(raf);
      size.disconnect();
      seen.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", wake);
      redraw.current = () => {};
    };
  }, []);

  return <canvas ref={canvasRef} data-gold-gate role="img" aria-label={`A golden gate, ${LABEL[phase]}`} className={`block w-full cursor-grab touch-pan-y active:cursor-grabbing ${className ?? ""}`} />;
}
