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
      // On a phone the ring is larger than the screen, so its edge never cuts through the copy; the rail still converges in the middle.
      sceneState.heroDia = innerWidth < 768 ? innerHeight * 1.5 : Math.min(innerHeight - HEADER, innerWidth) * 0.94;
      sceneState.heroX = 0;
      sceneState.heroY = -HEADER / innerHeight;
    };
    measure();
    addEventListener("resize", measure);
    return () => {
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
