/** Plain mutable state shared between the scroll triggers (writers) and the WebGL loop (reader). No React, no layout reads. */
export const sceneState = {
  /** 0..1 while the hero scrolls away. */
  heroP: 0,
  /** Continuous cue coordinate the camera has reached: -0.5 before the story, 0 = holding on gate 01, 0.5 = halfway to gate 02. */
  cam: -0.5,
  /** True while the pinned stage is on screen; the gate then frames the demo panel. */
  stage: false,
  /** Hero: ring diameter in px that frames the first screen, and its center as NDC. */
  heroDia: 0,
  heroX: 0,
  heroY: 0,
  /** Stage: demo panel center as NDC x, its vertical NDC center, and the ring diameter in px that frames it. */
  panelX: 0.33,
  panelY: 0,
  panelDia: 0,
  /** 1 right after the active cue changes, decays to 0; the gates flash with it. */
  flash: 0,
  /** Pointer in -1..1. */
  pointerX: 0,
  pointerY: 0,
};

export const GATES = 8;
