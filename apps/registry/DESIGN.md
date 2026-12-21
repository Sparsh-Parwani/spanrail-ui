---
name: Spanrail UI
description: A stage manager's prompt book for AI governance components, run in an obsidian blackout with cyan GO and spark-orange STANDBY.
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
  pass: "#34d399"
  fail: "#f87171"
  edited: "#c084fc"
  border-control: "#5e7685"
  focus: "#4cc0e6"
typography:
  display:
    fontFamily: "Big Shoulders Display Variable, Arial Narrow, ui-sans-serif, sans-serif"
    fontSize: "clamp(2.6rem, 9vw, 6rem)"
    fontWeight: 800
    lineHeight: 0.88
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Big Shoulders Display Variable, Arial Narrow, ui-sans-serif, sans-serif"
    fontSize: "3rem"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Schibsted Grotesk Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.4
  body:
    fontFamily: "Schibsted Grotesk Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "JetBrains Mono Variable, ui-monospace, Menlo, Consolas, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0.06em"
rounded:
  md: "6px"
  lg: "8px"
  full: "9999px"
spacing:
  row: "20px"
  gutter: "16px"
  section: "80px"
components:
  button-ghost:
    backgroundColor: "{colors.subtle}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.md}"
    height: "44px"
    padding: "0 12px"
  code-block:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.lg}"
    padding: "12px"
  cue-row:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink-primary}"
    padding: "20px 0"
  lamp-go:
    textColor: "{colors.ink-secondary}"
    typography: "{typography.label}"
  lamp-standby:
    textColor: "{colors.ink-secondary}"
    typography: "{typography.label}"
---

# Design System: Spanrail UI

## Overview
**Creative North Star: "The Prompt Book"**

Spanrail UI is a stage manager's prompt book run in a blackout. An agent proposes, a human calls the cue. The page is an obsidian ground with ruled cue-sheet lines, numbered cues and two working lights: spark orange means STANDBY, brand cyan means GO. Everything else stays out of the way so the live components are the show.

The system refuses the dark-docs default of a centered hero over a grid of equal cards. Structure comes from the sheet: ruled rows, numerals, and a state word on every row. It also refuses decoration that carries no state: no gradients, glass, glow, or shadow.

**Key Characteristics:**
- Blackout ground (obsidian), borders as whispers, no shadows.
- Condensed display caps for headlines; a plain grotesk for reading; mono for cue numbers, commands and states.
- State is always a word as well as a color: `[ STANDBY ]`, `[ GO ]`, `[ HELD ]`.
- Three themes (obsidian, light, high-contrast) share one set of semantic tokens; values are fixed to match Spanrail Cloud.

## Colors
One cyan accent, one orange accent, and status colors reserved for outcomes. Values above are the obsidian theme; light and high-contrast keep the same token names (see packages/tokens/tokens.json, 105 contrast pairs enforced at build).

### Primary
- **GO Cyan** (brand #2ea8d1, brand-text #4cc0e6): the called-GO state, primary links on hover, the cue rule that draws in when a row is called.
### Secondary
- **STANDBY Spark** (spark #f2994a): the waiting state and policy warnings only.
### Neutral
- **Blackout** (canvas #050b0f): page ground. **Surface** (#0c161c), **Subtle** (#14232b) and **Raised** (#1b2d37) step up for headers, buttons and selected rows.
- **Ink** primary #f0f5f7, secondary #93a6b1, muted #788d99 (muted is for numerals and metadata, never for the only copy of a fact).
### Named Rules
**The Two Lights Rule.** Only cyan (GO) and orange (STANDBY) act as signal colors. Pass green, fail red and edited violet are outcomes inside components and validator output, never page chrome.
**The Word Beside The Light Rule.** A lamp never appears without its state word.

## Typography
**Display Font:** Big Shoulders Display Variable (Arial Narrow fallback). **Body Font:** Schibsted Grotesk Variable. **Label/Mono Font:** JetBrains Mono Variable.

Big Shoulders is a compressed signage voice: caps at weight 800, tight leading. Schibsted Grotesk keeps long reading comfortable. Mono carries everything the machine says.

### Hierarchy
- **Display** (800, clamp 2.6rem to 6rem, 0.88, -0.025em, uppercase): page hero only.
- **Headline** (800, 3rem, 1, uppercase): section titles on the home page and component names on docs pages (up to 3.75rem there).
- **Title** (600, 1.25rem): cue names.
- **Body** (400, 1rem to 1.125rem, 1.6, max 65ch): descriptions; docs tables run at 13px.
- **Label** (mono 12 to 13px, +0.06em on lamp states): cue numbers, commands, lamp states.

## Layout
A 1280px container (max-w-7xl) with 16px gutters. The home page is a single column of full-width sections with 80px to 96px between them; the hero is a two-column grid (about 1.05fr to 1fr) that stacks below 1024px. The docs shell adds a sticky 256px cue-numbered sidebar at 1024px and up. Cue rows use 20px vertical padding and a number column of 40px (mobile) or 56px (sm and up). Content wraps; nothing scrolls horizontally at 360px.

## Elevation & Depth
Flat. Depth is tonal (canvas, surface, subtle, raised) and a 1px whisper border. There are no shadows. Sticky header sits on solid surface, never blurred.

## Shapes
Panels and code blocks use an 8px radius, buttons 6px, lamps are round (3 states differ in shape as well as color: ring, filled dot, filled square). Cue rows are ruled lines, not boxes.

## Components
### Cue Row
The signature component: a number in mono, a title link (the whole row is the hit area), a one-line purpose, the install command in muted mono, and a lamp. A 1px cyan rule draws across the top edge when the row is called GO on scroll.
### Lamp
Ring and `[ STANDBY ]` in spark while waiting; filled cyan dot and `[ GO ]` when called; filled red square and `[ HELD ]` when rejected. Standby breathes (opacity), GO flashes once.
### Code Block
Canvas background, 8px radius, label bar with a Copy button (44px target). One-line commands wrap; multi-line code scrolls and is keyboard focusable.
### Button (ghost)
Subtle background, control border (#5e7685), 44px minimum height, 6px radius. Hover raises the border to the line-hover token. Focus is a 2px focus-colored outline with 2px offset.
### Navigation
Sticky solid header with display-face wordmark, text links at 44px height, and a labelled Theme select. Under 768px links collapse into a Menu button (aria-expanded) with a stacked panel.

## Do's and Don'ts
### Do:
- **Do** pair every lamp with its state word and keep the order `[ STANDBY ]` then `[ GO ]`.
- **Do** animate transform and opacity only, never pin the page, and show everything lit under reduced motion or without JS.
- **Do** use token utilities (`bg-surface`, `text-ink-secondary`, `border-line`) so all three themes work.
- **Do** keep targets at 44px and body inputs at 16px.
### Don't:
- **Don't** dim text with opacity while a cue waits: it drops below 4.5:1 (axe fails).
- **Don't** add eyebrows or kickers above headlines.
- **Don't** put shadows, gradients, glass or glow on any surface.
- **Don't** use palette colors or hex values; the MCP `validate_usage` rule flags them.
- **Don't** nest bordered cards inside bordered cards on the page shell (component demos keep their own card).
