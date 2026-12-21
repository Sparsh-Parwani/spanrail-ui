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

const GAP = 16;
const FIRST_GATE = 18;
const START_Z = 8;
/** The entry ring frames the first screen. The camera starts ENTRY_DIST in front of it and flies through it. */
const ENTRY_Z = 0.5;
const ENTRY_DIST = START_Z - ENTRY_Z;
/** How far ahead of the camera the active gate holds. The gate is scaled so it frames the demo panel at this distance. */
const HOLD = 9.5;
const FOV = 60;
const HALF_TAN = Math.tan((FOV / 2) * (Math.PI / 180));
const camZ = (c: number) => -FIRST_GATE + HOLD - c * GAP;

const PARTICLE_VERT = `
uniform float uTime; uniform float uK; uniform float uSize; uniform float uPx; uniform vec2 uMouse; uniform vec3 uCam;
attribute float aSeed; varying float vA; varying float vMix;
void main() {
  vec3 p = position;
  p.xy *= uK;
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
  gl_PointSize = min(uSize * uPx * (0.6 + aSeed) * (30.0 / max(-mv.z, 0.1)), 26.0 * uPx);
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
 * One fixed canvas behind the whole home page. A camera rides a rail through an entry ring and then eight gates.
 * Scroll decides where it is, the pointer bends nearby particles, and each gate goes from standby (orange) to go
 * (cyan) as its cue is called. Budgeted for integrated GPUs: one context, dpr capped, no post-processing, paused
 * when the tab is hidden, a static frame under prefers-reduced-motion, and it steps its own quality down when
 * frames run long.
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
      const maxDpr = phone ? 1 : 1.25;
      renderer.setPixelRatio(Math.min(devicePixelRatio, maxDpr));
      renderer.setClearColor(BG, 1);

      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(BG, 0.016);
      const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 220);
      const world = new THREE.Group();
      scene.add(world);

      const disposables: { dispose: () => void }[] = [];
      const track = <T extends { dispose: () => void }>(o: T): T => (disposables.push(o), o);

      // Gates: index 0 is the entry ring, 1..8 are the cues.
      const tickGeo = track(new THREE.BoxGeometry(0.035, 0.3, 0.035));
      const ringGeo = track(new THREE.TorusGeometry(3, 0.028, 8, 128));
      const haloGeo = track(new THREE.TorusGeometry(3, 0.1, 8, 128));
      const scratch = new THREE.Object3D();
      const TICKS = [72, 60, 72, 48, 84, 60, 72, 96, 66];
      const innerGeo = track(new THREE.TorusGeometry(2.55, 0.012, 6, 96));
      const innerTickGeo = track(new THREE.BoxGeometry(0.05, 0.16, 0.035));
      const gates = Array.from({ length: GATES + 1 }, (_, i) => {
        const ringMat = track(new THREE.MeshBasicMaterial({ color: DIM.clone() }));
        const haloMat = track(new THREE.MeshBasicMaterial({ color: DIM.clone(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
        const g = new THREE.Group();
        g.position.set(0, 0, i === 0 ? ENTRY_Z : -(FIRST_GATE + (i - 1) * GAP));
        const nTicks = TICKS[i]!;
        const ticks = new THREE.InstancedMesh(tickGeo, ringMat, nTicks);
        for (let t = 0; t < nTicks; t++) {
          const a = (t / nTicks) * Math.PI * 2;
          scratch.position.set(Math.cos(a) * 3.42, Math.sin(a) * 3.42, 0);
          scratch.rotation.set(0, 0, a + Math.PI / 2);
          scratch.scale.set(1, t % 6 === 0 ? 1.7 : 1, 1);
          scratch.updateMatrix();
          ticks.setMatrixAt(t, scratch.matrix);
        }
        // Outer dial turns one way, an inner dial the other, so no two gates read the same.
        const dial = new THREE.Group();
        dial.add(ticks);
        const inner = new THREE.Group();
        const innerTicks = new THREE.InstancedMesh(innerTickGeo, ringMat, 24);
        for (let t = 0; t < 24; t++) {
          const a = (t / 24) * Math.PI * 2;
          scratch.position.set(Math.cos(a) * 2.8, Math.sin(a) * 2.8, 0);
          scratch.rotation.set(0, 0, a + Math.PI / 2);
          scratch.scale.set(1, 1, 1);
          scratch.updateMatrix();
          innerTicks.setMatrixAt(t, scratch.matrix);
        }
        inner.add(new THREE.Mesh(innerGeo, ringMat), innerTicks);
        g.add(new THREE.Mesh(ringGeo, ringMat), new THREE.Mesh(haloGeo, haloMat), dial, inner);
        world.add(g);
        return { g, dial, inner, ringMat, haloMat, ticks, innerTicks, dir: i % 2 ? 1 : -1 };
      });

      // Rails and sleepers
      const railLen = FIRST_GATE + GATES * GAP + 30;
      const railMat = track(new THREE.MeshBasicMaterial({ color: RAIL }));
      const railGeo = track(new THREE.BoxGeometry(0.07, 0.07, railLen));
      const rails = [-1, 1].map((s) => {
        const r = new THREE.Mesh(railGeo, railMat);
        r.position.set(s * 1.3, -1.7, -(railLen / 2) + 22);
        world.add(r);
        return { r, s };
      });
      const sleeperGeo = track(new THREE.BoxGeometry(3.1, 0.05, 0.16));
      const sleeperMat = track(new THREE.MeshBasicMaterial({ color: DIM }));
      const count = Math.floor(railLen / 1.2);
      const sleepers = new THREE.InstancedMesh(sleeperGeo, sleeperMat, count);
      for (let i = 0; i < count; i++) {
        scratch.position.set(0, 0, 22 - i * 1.2);
        scratch.rotation.set(0, 0, 0);
        scratch.scale.set(1, 1, 1);
        scratch.updateMatrix();
        sleepers.setMatrixAt(i, scratch.matrix);
      }
      world.add(sleepers);

      // Light pulses run down both rails so the track feels live.
      const pulseGeo = track(new THREE.BoxGeometry(0.1, 0.1, 3.2));
      const pulseMat = track(new THREE.MeshBasicMaterial({ color: CYAN.clone(), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
      const pulses = Array.from({ length: 10 }, (_, i) => {
        const m = new THREE.Mesh(pulseGeo, pulseMat);
        world.add(m);
        return Object.assign(m, { sx: i % 2 ? 1 : -1, off: (i / 10) * railLen });
      });

      // Hyperspeed streaks, static in the world so the camera flight stretches them past you. Desktop only.
      if (!phone) {
        const streakGeo = track(new THREE.BoxGeometry(0.022, 0.022, 1));
        const streakMat = track(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
        const N = 900;
        const streaks = new THREE.InstancedMesh(streakGeo, streakMat, N);
        const col = new THREE.Color();
        for (let i = 0; i < N; i++) {
          const a = Math.random() * Math.PI * 2;
          const r = 4.2 + Math.pow(Math.random(), 0.7) * 11;
          scratch.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.75, 22 - Math.random() * railLen);
          scratch.rotation.set(0, 0, 0);
          scratch.scale.set(1, 1, 2 + Math.random() * 12);
          scratch.updateMatrix();
          streaks.setMatrixAt(i, scratch.matrix);
          streaks.setColorAt(i, col.copy(Math.random() > 0.8 ? SPARK : CYAN).multiplyScalar(0.5 + Math.random() * 0.5));
        }
        streaks.frustumCulled = false;
        world.add(streaks);
      }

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
        uK: { value: 1 },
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
      world.add(points);

      // Phones get a calm particle field only: rings, rails and pulses would sit behind the copy and cut through it.
      if (phone) {
        for (const g of gates) g.g.visible = false;
        for (const { r } of rails) r.visible = false;
        sleepers.visible = false;
        for (const p of pulses) p.visible = false;
      }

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
      let cz = START_Z;
      let prevCz = START_Z;
      let fov = FOV;
      let px = 0;
      let py = 0;
      let gk = 1;
      let wx = 0;
      let wy = 0;
      // Adaptive quality: step down if frames stay long.
      let ema = 0.016;
      let frames = 0;
      let quality = 0;

      const draw = (dt: number) => {
        t += dt;
        px = THREE.MathUtils.damp(px, sceneState.pointerX, 3, dt);
        py = THREE.MathUtils.damp(py, sceneState.pointerY, 3, dt);

        // Hold on the active gate, then fly through it to the next.
        const hp = sceneState.heroP;
        const base = START_Z + (camZ(-0.5) - START_Z) * hp;
        const wantZ = base - (sceneState.cam + 0.5) * GAP;
        prevCz = cz;
        cz = THREE.MathUtils.damp(cz, reduced ? START_Z : wantZ, 12, dt);
        const speed = dt > 0 ? Math.abs(cz - prevCz) / dt : 0;
        fov = THREE.MathUtils.damp(fov, FOV + Math.min(14, speed * 0.45), 6, dt);
        if (Math.abs(camera.fov - fov) > 0.01) {
          camera.fov = fov;
          camera.updateProjectionMatrix();
        }

        // Entry ring frames the first screen, then the active gate frames the demo panel. The scene is scaled with the
        // gate and the projection (not the world) is shifted, so the rail converges on whatever the ring is framing.
        const w = reduced ? 0 : THREE.MathUtils.smoothstep(hp, 0.2, 0.9);
        const stageOn = sceneState.stage && !reduced;
        const kEntry = sceneState.heroDia > 0 ? (sceneState.heroDia / innerHeight) * ((ENTRY_DIST * HALF_TAN)) / 3 : 1;
        const kStage = stageOn && sceneState.panelDia > 0 ? (sceneState.panelDia / innerHeight) * (HOLD * HALF_TAN) / 3 : 1;
        gk = THREE.MathUtils.damp(gk, kEntry + (kStage - kEntry) * w, 5, dt);
        const tx = sceneState.heroX + ((stageOn ? sceneState.panelX : 0) - sceneState.heroX) * w;
        const ty = sceneState.heroY + ((stageOn ? sceneState.panelY : 0) - sceneState.heroY) * w;
        wx = THREE.MathUtils.damp(wx, tx, 5, dt);
        wy = THREE.MathUtils.damp(wy, ty, 5, dt);
        camera.setViewOffset(innerWidth, innerHeight, -wx * innerWidth * 0.5, wy * innerHeight * 0.5, innerWidth, innerHeight);

        const R = 3 * gk;
        for (const { r, s } of rails) r.position.set(s * 0.43 * R, -0.6 * R, r.position.z);
        sleepers.scale.set(gk, 1, 1);
        sleepers.position.y = -0.6 * R + 1.7 - 1.74 + 0.04;
        for (let i = 0; i < gates.length; i++) {
          const gt = gates[i]!;
          gt.g.scale.setScalar(i === 0 ? kEntry : gk);
          gt.g.visible = !phone && Math.abs(gt.g.position.z - cz) < 100;
          if (!reduced) {
            gt.dial.rotation.z += dt * 0.12 * gt.dir;
            gt.inner.rotation.z -= dt * 0.3 * gt.dir;
          }
        }
        for (const p of pulses) {
          const z = 22 - ((t * 11 + p.off) % railLen);
          p.position.set(p.sx * 0.43 * R, -0.6 * R + 0.02, z);
        }
        sceneState.flash = Math.max(0, sceneState.flash - dt * 3);

        camera.position.set(px * 0.35, py * 0.25, cz);
        camera.rotation.set(py * 0.025, -px * 0.035, 0);

        // A gate goes from standby (orange) to go (cyan) as its cue is called: when the camera starts to leave it.
        let next = -1;
        for (let i = 0; i < gates.length; i++) {
          const go = i === 0 ? hp > 0.08 : sceneState.cam > i - 1 + 0.1;
          if (!go) { next = i; break; }
        }
        const kk = 1 - Math.exp(-6 * dt);
        for (let i = 0; i < gates.length; i++) {
          const g = gates[i]!;
          const go = next === -1 || i < next;
          target.copy(go ? CYAN : i === next ? SPARK : DIM);
          g.ringMat.color.lerp(target, kk);
          g.haloMat.color.lerp(target, kk);
          const wantO = (go ? 0.3 : i === next ? 0.24 + 0.14 * Math.sin(t * 4) : 0) + (go || i === next ? sceneState.flash * 0.45 : 0);
          g.haloMat.opacity = THREE.MathUtils.lerp(g.haloMat.opacity, wantO, kk);
        }
        uniforms.uK.value = gk;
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

        // Step quality down once if the average frame stays over ~30ms: first pixel ratio, then half the particles.
        ema += (dt - ema) * 0.05;
        if (++frames > 90 && ema > 0.03 && quality < 2) {
          frames = 0;
          quality++;
          if (quality === 1) {
            renderer.setPixelRatio(1);
            uniforms.uPx.value = 1;
            size();
          } else {
            pGeo.setDrawRange(0, Math.floor(n / 2));
          }
        }
      };
      // Reduced motion: one static frame. Let colors and scale settle first so it matches the live scene's resting state.
      const still = () => {
        for (let i = 0; i < 40; i++) draw(0.05);
      };
      const run = () => {
        cancelAnimationFrame(raf);
        last = performance.now();
        if (reduced) still();
        else raf = requestAnimationFrame(loop);
      };

      const onVisibility = () => (document.hidden ? cancelAnimationFrame(raf) : run());
      const onPointer = (e: PointerEvent) => {
        sceneState.pointerX = (e.clientX / innerWidth) * 2 - 1;
        sceneState.pointerY = -((e.clientY / innerHeight) * 2 - 1);
      };
      const onResize = () => {
        size();
        if (reduced) still();
      };
      const onLost = (e: Event) => {
        e.preventDefault();
        cancelAnimationFrame(raf);
        canvas.style.opacity = "0";
      };
      // three.js re-uploads its GPU state on restore; we only need to start drawing again.
      const onRestored = () => {
        canvas.style.opacity = "1";
        run();
      };

      document.addEventListener("visibilitychange", onVisibility);
      addEventListener("pointermove", onPointer, { passive: true });
      addEventListener("resize", onResize);
      canvas.addEventListener("webglcontextlost", onLost);
      canvas.addEventListener("webglcontextrestored", onRestored);

      // Compile shaders off the main thread where the browser supports it, then start drawing.
      void renderer
        .compileAsync(scene, camera)
        .catch(() => {})
        .then(() => {
          if (disposed) return;
          run();
          canvas.style.opacity = "1";
        });

      cleanup = () => {
        cancelAnimationFrame(raf);
        document.removeEventListener("visibilitychange", onVisibility);
        removeEventListener("pointermove", onPointer);
        removeEventListener("resize", onResize);
        canvas.removeEventListener("webglcontextlost", onLost);
        canvas.removeEventListener("webglcontextrestored", onRestored);
        for (const d of disposables) d.dispose();
        sleepers.dispose();
        for (const gt of gates) {
          gt.ticks.dispose();
          gt.innerTicks.dispose();
        }
        for (const p of pulses) p.geometry.dispose();
        // No forceContextLoss: under React strict mode the effect re-runs on the same canvas, and a lost context would blank it.
        renderer.dispose();
      };
    };

    // The loader mounts this only once the main thread is idle, so GPU setup never competes with first paint.
    start();

    return () => {
      disposed = true;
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
