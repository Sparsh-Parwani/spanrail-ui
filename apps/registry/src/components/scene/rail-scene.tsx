"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GATES, sceneState } from "./scene-store";

// Decorative scene colors. They mirror the obsidian tokens (canvas, subtle, brand, spark) because shader
// uniforms cannot read CSS variables; the DOM above this canvas uses the real tokens.
const BG = 0x050b0f;
const CYAN = new THREE.Color(0x2ea8d1);
const SPARK = new THREE.Color(0xf2994a);
const DIM = new THREE.Color(0x1b2d37);
const RAIL = new THREE.Color(0x3a5260);

const GAP = 14;
const FIRST_GATE = 16;
const START_Z = 8;
/** Camera z when the hero has fully scrolled away: just before the first cue is called. */
const STORY_Z = -(FIRST_GATE - 0.4 * GAP);

const PARTICLE_VERT = `
uniform float uTime; uniform float uSize; uniform float uPx; uniform vec2 uMouse; uniform vec3 uCam;
attribute float aSeed; varying float vA; varying float vMix;
void main() {
  vec3 p = position;
  p.z += uTime * (0.6 + aSeed * 0.8);
  p.z = mod(p.z + 150.0, 170.0) - 150.0;
  p.x += sin(uTime * 0.3 + aSeed * 20.0) * 0.4;
  p.y += cos(uTime * 0.25 + aSeed * 17.0) * 0.4;
  vec2 m = uCam.xy + uMouse * vec2(9.0, 5.0);
  float dz = abs(p.z - uCam.z + 14.0);
  float push = smoothstep(4.5, 0.0, distance(p.xy, m)) * smoothstep(40.0, 0.0, dz);
  p.xy += normalize(p.xy - m + vec2(0.0001)) * push * 2.2;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * uPx * (0.6 + aSeed) * (30.0 / max(-mv.z, 0.1));
  vA = smoothstep(95.0, 8.0, -mv.z) * smoothstep(0.0, 3.0, -mv.z);
  vMix = step(0.84, aSeed);
}`;
const PARTICLE_FRAG = `
uniform vec3 uCyan; uniform vec3 uSpark; varying float vA; varying float vMix;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d); a *= a;
  gl_FragColor = vec4(mix(uCyan, uSpark, vMix), a * vA * 0.95);
  #include <colorspace_fragment>
}`;

/**
 * One fixed canvas behind the whole home page. A camera rides a rail through eight gates; scroll drives
 * where it is, the pointer bends nearby particles, and each gate goes from standby (orange) to go (cyan)
 * as the camera passes it. Budgeted for integrated GPUs: one context, dpr capped, no post-processing,
 * paused when the tab is hidden, a single static frame under prefers-reduced-motion.
 */
export default function RailScene() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const phone = innerWidth < 768;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const cores = navigator.hardwareConcurrency ?? 4;
    const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
    if (conn?.saveData || cores <= 1 || (cores <= 2 && mem <= 2)) return;

    let disposed = false;
    let raf = 0;
    let cleanup = () => {};

    const start = () => {
      if (disposed) return;
      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: !phone,
          alpha: false,
          powerPreference: "high-performance",
          // Refuse software rendering. Append ?gl=any to the URL to override while testing headless.
          failIfMajorPerformanceCaveat: !location.search.includes("gl=any"),
        });
      } catch {
        return;
      }
      renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 1 : 1.25));
      renderer.setClearColor(BG, 1);

      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(BG, 0.018);
      const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 220);

      const disposables: { dispose: () => void }[] = [];
      const track = <T extends { dispose: () => void }>(o: T): T => (disposables.push(o), o);

      // Gates
      const ringGeo = track(new THREE.TorusGeometry(3, 0.05, 8, 96));
      const haloGeo = track(new THREE.TorusGeometry(3, 0.24, 8, 96));
      const gates = Array.from({ length: GATES }, (_, i) => {
        const ringMat = track(new THREE.MeshBasicMaterial({ color: DIM.clone() }));
        const haloMat = track(new THREE.MeshBasicMaterial({ color: DIM.clone(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
        const g = new THREE.Group();
        g.position.set(0, 0.6, -(FIRST_GATE + i * GAP));
        g.add(new THREE.Mesh(ringGeo, ringMat), new THREE.Mesh(haloGeo, haloMat));
        scene.add(g);
        return { z: g.position.z, ringMat, haloMat };
      });

      // Rails and sleepers
      const railLen = FIRST_GATE + GATES * GAP + 30;
      const railMat = track(new THREE.MeshBasicMaterial({ color: RAIL }));
      const railGeo = track(new THREE.BoxGeometry(0.07, 0.07, railLen));
      for (const x of [-1.3, 1.3]) {
        const r = new THREE.Mesh(railGeo, railMat);
        r.position.set(x, -1.7, -(railLen / 2) + 22);
        scene.add(r);
      }
      const sleeperGeo = track(new THREE.BoxGeometry(3.1, 0.05, 0.16));
      const sleeperMat = track(new THREE.MeshBasicMaterial({ color: DIM }));
      const count = Math.floor(railLen / 1.2);
      const sleepers = new THREE.InstancedMesh(sleeperGeo, sleeperMat, count);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < count; i++) {
        dummy.position.set(0, -1.74, 22 - i * 1.2);
        dummy.updateMatrix();
        sleepers.setMatrixAt(i, dummy.matrix);
      }
      scene.add(sleepers);

      // Particles
      const n = phone ? 1400 : 3200;
      const pos = new Float32Array(n * 3);
      const seed = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = 3.6 + Math.pow(Math.random(), 0.6) * 13;
        pos[i * 3] = Math.cos(a) * r;
        pos[i * 3 + 1] = Math.sin(a) * r * 0.7;
        pos[i * 3 + 2] = -150 + Math.random() * 170;
        seed[i] = Math.random();
      }
      const pGeo = track(new THREE.BufferGeometry());
      pGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      pGeo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
      const uniforms = {
        uTime: { value: 0 },
        uSize: { value: 1.9 },
        uPx: { value: renderer.getPixelRatio() },
        uMouse: { value: new THREE.Vector2() },
        uCam: { value: new THREE.Vector3() },
        uCyan: { value: CYAN.clone() },
        uSpark: { value: SPARK.clone() },
      };
      const pMat = track(new THREE.ShaderMaterial({ uniforms, vertexShader: PARTICLE_VERT, fragmentShader: PARTICLE_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      const points = new THREE.Points(pGeo, pMat);
      points.frustumCulled = false;
      scene.add(points);

      const size = () => {
        renderer.setSize(innerWidth, innerHeight, false);
        camera.aspect = innerWidth / innerHeight;
        camera.updateProjectionMatrix();
      };
      size();

      // Scratch state (no per-frame allocation)
      const target = new THREE.Color();
      let t = 0;
      let last = performance.now();
      let camZ = START_Z;
      let px = 0;
      let py = 0;

      const draw = (dt: number) => {
        t += dt;
        px = THREE.MathUtils.damp(px, sceneState.pointerX, 3, dt);
        py = THREE.MathUtils.damp(py, sceneState.pointerY, 3, dt);
        const wantZ = START_Z + (STORY_Z - START_Z) * sceneState.heroP + (GATES * GAP) * -sceneState.storyP;
        camZ = THREE.MathUtils.damp(camZ, reduced ? START_Z : wantZ, 6, dt);
        camera.position.set(px * 0.7 + Math.sin(t * 0.2) * 0.15, 1.1 + py * 0.35 + Math.cos(t * 0.17) * 0.08, camZ);
        camera.lookAt(px * 1.6, 0.5 + py * 0.5, camZ - 18);

        let next = -1;
        for (let i = 0; i < GATES; i++) if (camZ > gates[i]!.z + 0.5) { next = i; break; }
        const k = 1 - Math.exp(-6 * dt);
        for (let i = 0; i < GATES; i++) {
          const g = gates[i]!;
          const passed = next === -1 || i < next;
          target.copy(passed ? CYAN : i === next ? SPARK : DIM);
          g.ringMat.color.lerp(target, k);
          g.haloMat.color.lerp(target, k);
          const wantO = passed ? 0.32 : i === next ? 0.22 + 0.14 * Math.sin(t * 4) : 0;
          g.haloMat.opacity = THREE.MathUtils.lerp(g.haloMat.opacity, wantO, k);
        }
        uniforms.uTime.value = reduced ? 0 : t;
        uniforms.uMouse.value.set(px, py);
        uniforms.uCam.value.copy(camera.position);
        renderer.render(scene, camera);
      };

      const loop = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        draw(dt);
        raf = requestAnimationFrame(loop);
      };
      const run = () => {
        cancelAnimationFrame(raf);
        last = performance.now();
        if (reduced) draw(0.016);
        else raf = requestAnimationFrame(loop);
      };

      const onVisibility = () => (document.hidden ? cancelAnimationFrame(raf) : run());
      const onPointer = (e: PointerEvent) => {
        sceneState.pointerX = (e.clientX / innerWidth) * 2 - 1;
        sceneState.pointerY = -((e.clientY / innerHeight) * 2 - 1);
      };
      const onResize = () => {
        size();
        if (reduced) draw(0.016);
      };
      const onLost = (e: Event) => {
        e.preventDefault();
        cancelAnimationFrame(raf);
        canvas.style.opacity = "0";
      };

      document.addEventListener("visibilitychange", onVisibility);
      addEventListener("pointermove", onPointer, { passive: true });
      addEventListener("resize", onResize);
      canvas.addEventListener("webglcontextlost", onLost);

      run();
      canvas.style.opacity = "1";

      cleanup = () => {
        cancelAnimationFrame(raf);
        document.removeEventListener("visibilitychange", onVisibility);
        removeEventListener("pointermove", onPointer);
        removeEventListener("resize", onResize);
        canvas.removeEventListener("webglcontextlost", onLost);
        for (const d of disposables) d.dispose();
        sleepers.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
      };
    };

    // Keep the first paint and LCP free of GPU setup.
    const hasIdle = "requestIdleCallback" in window;
    const handle = hasIdle ? window.requestIdleCallback(start, { timeout: 300 }) : window.setTimeout(start, 250);

    return () => {
      disposed = true;
      if (hasIdle) window.cancelIdleCallback(handle);
      else clearTimeout(handle);
      cleanup();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full opacity-0 transition-opacity duration-700"
      style={{ contain: "strict", transform: "translateZ(0)" }}
    />
  );
}
