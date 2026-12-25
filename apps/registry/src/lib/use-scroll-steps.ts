import { useCallback, useEffect, useRef, type RefObject } from "react";

const TYPING = "textarea, input:not([type=range], [type=checkbox], [type=radio], [type=button], [readonly])";

/**
 * Steps that follow the scroll while their `.story-pin` is held inside a taller `.story-track` (globals.css decides where that
 * happens). Each step owns an equal stretch of the track. The scroll itself stays native and is the source of truth: `goTo` moves
 * the page to the stretch of a step picked by hand, so the two never disagree.
 */
export function useScrollSteps(track: RefObject<HTMLElement | null>, pin: RefObject<HTMLElement | null>, count: number, onStep: (step: number) => void) {
  /** True while the page is on its way to a step picked by hand, so the steps it passes stay put. */
  const travelling = useRef(false);

  /** How far the page has scrolled into the track, or null where nothing is pinned. */
  const progress = useCallback(() => {
    // The width comes first: on phones a style read would wake a section that is being skipped.
    if (!track.current || !pin.current || !matchMedia("(min-width: 1024px)").matches) return null;
    const style = getComputedStyle(pin.current);
    if (style.position !== "sticky") return null;
    const box = track.current.getBoundingClientRect();
    return { from: parseFloat(style.top) - box.top, travel: box.height - pin.current.offsetHeight };
  }, [track, pin]);

  const goTo = useCallback(
    (step: number) => {
      const at = progress();
      if (!at) return;
      const pinned = at.from >= 0 && at.from <= at.travel;
      travelling.current = !pinned;
      // Inside the track the page can jump unseen, because the content is pinned.
      window.scrollTo({ top: window.scrollY + ((step + 0.5) / count) * at.travel - at.from, behavior: pinned ? "instant" : "smooth" });
    },
    [count, progress],
  );

  useEffect(() => {
    let frame = 0;
    const follow = () => {
      frame = 0;
      const at = progress();
      if (!at || travelling.current) return;
      // Never take a step away from someone typing in it.
      const field = document.activeElement;
      if (field?.matches(TYPING) && pin.current?.contains(field)) return;
      onStep(Math.min(count - 1, Math.max(0, Math.floor((at.from / at.travel) * count))));
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(follow);
    };
    const arrived = () => {
      travelling.current = false;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("scrollend", arrived);
    // A scroll by hand ends the journey too, and is all there is where scrollend is missing.
    window.addEventListener("wheel", arrived, { passive: true });
    window.addEventListener("touchmove", arrived, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("scrollend", arrived);
      window.removeEventListener("wheel", arrived);
      window.removeEventListener("touchmove", arrived);
    };
  }, [count, onStep, pin, progress]);

  return { goTo, pinned: progress };
}
