/** The page as one story, in page order: how the threads behind it move and glow in each section. */
export const CHAPTERS = [
  // Proposed
  { id: "start", mood: { spread: 1, speed: 1, warm: 0 } },
  // Stopped
  { id: "cue-sheet", mood: { spread: 0.45, speed: 0.6, warm: 0 } },
  // Checked
  { id: "proof", mood: { spread: 0.75, speed: 0.4, warm: 0 } },
  // Rejected
  { id: "agents", mood: { spread: 0.9, speed: 1.2, warm: 0.9 } },
  // Shipped
  { id: "install", mood: { spread: 1, speed: 1, warm: 0 } },
] as const;
