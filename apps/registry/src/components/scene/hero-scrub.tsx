"use client";

import { useEffect } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { sceneState } from "./scene-store";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const HEADER = 56;

/** Sizes the entry ring to the first screen and maps the hero scrolling away to 0..1 so the camera flies through it. */
export function HeroScrub() {
  useEffect(() => {
    const measure = () => {
      const demo = document.getElementById("hero-demo");
      const copy = document.getElementById("hero-copy");
      if (innerWidth >= 1024 && demo && copy) {
        // Wide screens: the ring frames the live demo, exactly as the gates do later. Hero sits at the top of the page.
        const r = demo.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + scrollY + r.height / 2;
        const textRight = copy.getBoundingClientRect().right;
        sceneState.heroX = (cx / innerWidth) * 2 - 1;
        sceneState.heroY = -((cy - innerHeight / 2) * 2) / innerHeight;
        sceneState.heroDia = Math.min(innerHeight * 0.96, Math.hypot(r.width, Math.min(r.height, innerHeight - 96)) * 0.94, (2 * (cx - textRight - 8)) / 1.2);
        return;
      }
      // Phones and tablets: the ring is larger than the screen so its edge never cuts through the copy; the rail still converges in the middle.
      sceneState.heroDia = innerWidth < 768 ? innerHeight * 1.5 : Math.min(innerHeight - HEADER, innerWidth) * 0.94;
      sceneState.heroX = 0;
      sceneState.heroY = -HEADER / innerHeight;
    };
    measure();
    const ro = new ResizeObserver(measure);
    const demoEl = document.getElementById("hero-demo");
    if (demoEl) ro.observe(demoEl);
    addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      removeEventListener("resize", measure);
      sceneState.heroDia = 0;
    };
  }, []);

  useGSAP(() => {
    const hero = document.getElementById("hero-section");
    if (!hero) return;
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const st = ScrollTrigger.create({
        trigger: hero,
        start: "top top",
        end: "bottom top",
        scrub: true,
        onUpdate: (self) => {
          sceneState.heroP = self.progress;
        },
      });
      return () => {
        st.kill();
        sceneState.heroP = 0;
      };
    });
  }, []);
  return null;
}
