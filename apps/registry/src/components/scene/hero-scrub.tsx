"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { sceneState } from "./scene-store";

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Maps the hero scrolling away to 0..1 so the camera starts moving down the rail before the story pins. */
export function HeroScrub() {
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
