---
name: Spanrail UI
description: The Spanrail design system, carried over from spanrail.vercel.app. Dark ocean and amber, solid surfaces, medium-weight Plus Jakarta Sans.
colors:
  canvas: "#050b0f"
  surface: "#0c161c"
  subtle: "#14232b"
  raised: "#1b2d37"
  ink-primary: "#f0f5f7"
  ink-secondary: "#93a6b1"
  ink-muted: "#788d99"
  brand: "#2ea8d1"
  brand-text: "#4cc0e6"
  spark: "#f2994a"
typography:
  h1: { fontFamily: "Plus Jakarta Sans Variable", fontSize: "clamp(2.2rem, 4.8vw, 4.125rem)", fontWeight: 500, lineHeight: 1.06, letterSpacing: "-0.032em" }
  h2: { fontFamily: "Plus Jakarta Sans Variable", fontSize: "clamp(1.68rem, 3vw, 2.5rem)", fontWeight: 500, lineHeight: 1.12, letterSpacing: "-0.028em" }
  body: { fontFamily: "Plus Jakarta Sans Variable", fontSize: "1rem", fontWeight: 400, lineHeight: 1.6 }
  mono: { fontFamily: "JetBrains Mono Variable", fontSize: "0.8125rem", fontWeight: 400 }
rounded:
  card: "24px"
  panel: "16px"
  control: "9999px"
spacing:
  container: "1080px"
  gutter: "16px / 24px / 32px"
  nav: "56px, 64px from 768px"
  section: "80px"
---

# Spanrail UI design system

The source of truth for the look is the Spanrail site. Colors are the obsidian theme in `packages/tokens`; never write hex in components.

## Type
Headings use `display-h1` and `display-h2` (weight 500, tight tracking, balanced). The hero headline ends in an amber full stop. Mono is for telemetry, commands and numbers. Sentence case everywhere.

## Layout
`shell` is the 1080px container with 16, 24 and 32px gutters. The header is `--nav-h` tall; anything sticky under it uses that variable.

## Surfaces
`card`: solid surface, whisper border, 24px radius, `--shadow-card`. `--shadow-stage` is for the one large demo stage. Never backdrop blur over an animating canvas.

## Controls
`btn-primary` is the frost-white pill. `btn-secondary` is the quiet pill. Both are at least 44px tall. Focus is a 2px focus-colored outline.

## Background
A fixed ocean and amber gradient with React Bits Web Threads over it: 12 thin threads, ocean to amber, that all cross behind the gold gate. It shares Spanrail's palette but not its Ghost Fibers, so the site reads as an extension and not a copy. The crossing follows the gate on scroll, then rests near the top while the threads quieten, most behind the text column. It is the only WebGL context. The threads drift and carry pulses of light through the gate every few seconds; around the pointer they spread and ripple, and a click on empty page sends a pulse. The crossing itself never moves off the gate. Phones and reduced motion get a still (`public/threads.avif`, made by `pnpm --filter registry threads`) pinned to the gate and turned on phones; data saver, weak devices and software rendering get the gradient alone. `copy-shade` sits behind the hero copy: any text over the threads must keep 4.5:1 against the brightest thread.

## Hero
Copy left (a short headline and one line under it, no status text), the gold gate right, then one full-width stage card with the live Approval gate, as on the Spanrail site. The gate is the old brain's node-and-line look drawn on a 2D canvas (no WebGL context). Approving the demo swings its doors open; rejecting turns it crimson; the mesh swells and lights up under the cursor, as the brain did; drag turns it.

## Components carousel
React Bits Depth Carousel, adapted: the names on the left as a hairline index list with an ocean marker (the old CapabilitiesGrid look), and a deck of equal cards: the front one runs the real component, three more recede behind it as pictures. Cards move like flash cards: out to the left, over, and behind the pile, one for every name passed. Depth is a dark overlay, never blur. A card always shows its whole component, never cropped or scrolled inside; give a demo that is too tall or too empty a `compact` case instead. Drag from the title bar only, and never capture the wheel. Pictures come from `pnpm --filter registry thumbs`.

## Proof band
One solid `card` split by hairlines, never separate boxes: label, large mono number, one short caption, then a picture that fills the cell. Every picture draws one mark per thing counted, so it adds up to its number; no plain bar charts. Show the real thing where there is one: real keys, real tool names, real theme colors. Ocean is the default mark and amber is the exception. Every figure is counted at build in `lib/metrics.ts`; none is typed by hand.

## Agents section
Index list left, stage right, as in the old CapabilitiesGrid, with the steps joined by a line of numbered nodes that fills down to the selected one. On wide screens the scroll plays it from 1 to 4. The stage shows the real output of one MCP call, made at build in `lib/agent-run.ts`: never write a result by hand. Errors sit under the line that caused them, like an editor. Red and green always come with a sign or a word.

## Install
One `card` split by a hairline: eight large toggle tiles with the component sketches, then the command they build beside the setup code. The card never changes size: room for the longest command is always held. Picked tiles have an ocean border and a check, never color alone.

## Footer
Plain link columns on the page background, as on the Spanrail site, then "Spanrail UI." at the full width of the container with an amber full stop that answers the hero's. The threads cross behind it as they cross behind the gate. Small print sits on a solid strip below, never over the threads.

## Scroll story
The deck of components and the agent run pin on wide screens and move one step per stretch of scroll; everything else scrolls normally. The scroll is never captured, and a step picked by hand always wins. The threads carry the mood: narrow while stopped, calm while checked, amber when rejected, bright when shipped. No chapter rail or progress bar.

## Social card
A photograph of the real hero, made by `pnpm --filter registry card`. Regenerate it whenever the hero changes; never draw a separate one.

## Navigation
Clear at the top of the page, solid with a hairline after 24px of scroll. Links are centred from 768px. Below that a Menu button opens the staggered panel (React Bits, adapted), which makes the page behind it inert.

## Copy
Short, crisp, to the point. One line where possible. No explanatory paragraphs and no status filler.

## Motion
GSAP, transform only. Text is never dimmed with opacity. Scrolling stays native. Reduced motion shows every state settled.
