import { FOCUS_COLOR } from "./focus-color.ts";
import { MODE_CSS } from "./theme/modes.ts";

const RESET =
  `*,*::before,*::after{box-sizing:border-box}` +
  `body,h1,h2,h3,h4,h5,h6,p,ul,ol,dl,dd,figure,blockquote,fieldset,legend{margin:0;padding:0}` +
  `h1,h2,h3,h4,h5,h6{font:inherit}ul,ol{list-style:none}fieldset{border:0;min-width:0}` +
  `button,input,textarea,select{font:inherit;color:inherit}img,video,svg,iframe{max-width:100%;display:block}img,video{height:auto}iframe{border:0}` +
  // Browsers use the same gray for light and dark fields, which is hard to read on both.
  `::placeholder{color:var(--k-placeholder,color-mix(in srgb,currentColor 65%,transparent));opacity:1}` +
  `table{border-collapse:collapse;width:100%}summary{cursor:pointer;list-style:none}summary::-webkit-details-marker{display:none}`;

const HELPERS =
  `.k-box>*,.k-box>[data-k-through]>*{grid-area:stack}` +
  `:focus-visible{outline:2px solid ${FOCUS_COLOR};outline-offset:2px}` +
  `main:focus{outline:none}[hidden]{display:none!important}` +
  `dialog{border:0;padding:0;color:inherit;background:none;max-width:none;max-height:none}` +
  // Shown above the page, but still a child of the button it was written in, which may not take the pointer at the moment.
  `dialog,[popover]{pointer-events:auto}html:has(dialog[open]){overflow:hidden}`;

// Animations only run when the user has not asked for reduced motion.
const MOTION =
  `@keyframes k-reveal{from{opacity:0;translate:0 24px}}` +
  `@media (prefers-reduced-motion:no-preference){html{scroll-behavior:smooth}` +
  `@supports (animation-timeline:view()){[data-k-reveal]{animation:k-reveal ease-out both;animation-timeline:view();animation-range:entry 0% entry 60%}}}`;

/** What every page has: a reset, light and dark mode, the focus ring, and helpers. Everything else about its look comes from a theme. */
export const BASE_CSS = `@layer k.reset{${RESET}${MODE_CSS}${HELPERS}${MOTION}}`;
