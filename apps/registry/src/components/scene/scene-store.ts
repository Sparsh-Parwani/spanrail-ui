/** Plain mutable state shared between the scroll triggers (writers) and the WebGL loop (reader). No React, no layout reads. */
export const sceneState = {
  /** 0..1 while the hero scrolls away. */
  heroP: 0,
  /** 0..1 across the cue story. */
  storyP: 0,
  /** Pointer in -1..1. */
  pointerX: 0,
  pointerY: 0,
};

export const GATES = 8;
