# Third-party code

Spanrail UI itself is MIT licensed. The files below are used by the documentation website only. They are not part of the installable registry (`registry.json`, `public/r`) and are not covered by this repository's MIT license; each keeps its own terms.

| File | Source | License | Changes |
|---|---|---|---|
| `apps/registry/src/components/vendor/react-bits/spotlight-card.tsx` | SpotlightCard from React Bits, https://reactbits.dev (github.com/DavidHDev/react-bits), copyright (c) 2026 David Haz | MIT + Commons Clause. Use as part of an application or website is allowed. Selling, sublicensing or redistributing the components themselves (alone, in a bundle, or ported) is not. | None to the component logic |
| GSAP, ScrollTrigger and `@gsap/react` (npm dependencies) | https://gsap.com | GreenSock standard "no charge" license, not MIT | None |

A test (`apps/registry/test/vendor.test.ts`) fails if vendored code is ever referenced from the registry.
