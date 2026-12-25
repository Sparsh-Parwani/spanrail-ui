# Third-party code

Spanrail UI itself is MIT licensed. The files below are used by the documentation website only. They are not part of the installable registry (`registry.json`, `public/r`) and are not covered by this repository's MIT license; each keeps its own terms. The full React Bits license is in [`apps/registry/src/components/vendor/react-bits/LICENSE.md`](apps/registry/src/components/vendor/react-bits/LICENSE.md).

| File | Source | License | Changes |
|---|---|---|---|
| `apps/registry/src/components/vendor/react-bits/staggered-menu.tsx` | StaggeredMenu from React Bits, https://reactbits.dev, copyright (c) 2026 David Haz | MIT + Commons Clause. Use as part of an application or website is allowed. Selling, sublicensing or redistributing the components themselves (alone, in a bundle, or ported) is not. | Controlled by the site nav, design tokens, sentence case, no backdrop blur or opacity fades, inert while closed; logo, socials and label cycling removed |
| `apps/registry/src/components/vendor/react-bits/web-threads.tsx` | WebThreads from React Bits, https://reactbits.dev, copyright (c) 2026 David Haz | MIT + Commons Clause (as above) | `hub` ref that moves the crossing point, `mood` ref that eases spread, speed and warmth, `lens` around the pointer, `beat` pulses through the crossing, `?gl=any` override for headless tests, no software rendering, capped render size, rebuild after a lost context, pointer listeners only when used, type checking off for this file. `public/threads.avif` is a still of its output |
| `apps/registry/src/components/vendor/react-bits/depth-carousel.tsx` | DepthCarousel from React Bits, https://reactbits.dev, copyright (c) 2026 David Haz | MIT + Commons Clause (as above) | Cards hold any content and have a back, the front card turns over and tucks behind the pile, controlled selection, drag from a handle only, own frame loop instead of GSAP; wheel capture, blur filters, autoplay, dots and buttons removed |
| `apps/registry/src/components/vendor/react-bits/split-text.tsx` | SplitText from React Bits, https://reactbits.dev, copyright (c) 2026 David Haz | MIT + Commons Clause (as above) | Only the masked rise and the `lift` hover spring are kept. Letters are split in the markup and move with CSS instead of GSAP; settled in the HTML, no opacity or blur, off under reduced motion |
| GSAP (npm dependency) | https://gsap.com | GreenSock standard "no charge" license, not MIT | None |

A test (`apps/registry/test/vendor.test.ts`) fails if vendored code is ever referenced from the registry.
