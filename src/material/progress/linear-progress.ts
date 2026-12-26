import { Element, mix, Modifier, widgetCss, type ModifierChain, type WithModifier } from "../../framework.ts";
import { forcedShape } from "../../building-blocks/index.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { colorRole, type ColorName } from "../theme/color-roles.ts";
import { Transitions } from "../theme/theme.ts";
import { lightDark, withBlack, withWhite } from "../theme/tones.ts";
import { partOf, progressAttrs, type ProgressValue } from "./progress-value.ts";

export interface LinearProgressDefaults extends Look<"indicator" | "track", "bar1" | "bar2" | "dashed"> {
  /** Default: "primary" */
  color?: ColorName | "inherit";
}
declare module "../look/customize.ts" {
  interface MaterialComponents { linearProgress: LinearProgressDefaults }
}
export interface LinearProgressProps extends WithModifier, LinearProgressDefaults, ProgressValue {
  /** How much is there already, like the part of a video that is loaded. */
  valueBuffer?: number;
  /** "query" runs the other way, for a question to a server before it answers. Default: what fits the values */
  variant?: "determinate" | "indeterminate" | "buffer" | "query";
}

const BAR = "data-m-bar";
const useLinearCss = widgetCss("material-linear", [
  "@keyframes m-linear-1{0%{inset-inline:-35% 100%}60%,to{inset-inline:100% -90%}}",
  "@keyframes m-linear-2{0%{inset-inline:-200% 100%}60%,to{inset-inline:107% -8%}}",
  "@keyframes m-linear-dots{0%{opacity:1;background-position:0 -23px}60%{opacity:0;background-position:0 -23px}to{opacity:1;background-position:-200px -23px}}",
  // Without motion there is a piece in the middle, which says that something is going on.
  `[${BAR}="1"]{inset-inline:30%}[${BAR}="2"]{display:none}`,
  `[data-m-linear=query]{rotate:180deg}[data-m-linear]:dir(rtl){--m-way:-1}`,
  `@media (prefers-reduced-motion:no-preference){[${BAR}="1"]{animation:m-linear-1 2.1s cubic-bezier(.65,.815,.735,.395) infinite}` +
    `[${BAR}="2"]{display:block;animation:m-linear-2 2.1s cubic-bezier(.165,.84,.44,1) 1.15s infinite}[${BAR}=dots]{animation:m-linear-dots 3s infinite linear}}`,
]);

const BASE = Modifier.css({ position: "absolute", "inset-block": "0" });
/** A bar as long as the track, pushed out of it as far as it is not there yet. */
const filled = (part: number): ModifierChain => BASE.css({ width: "100%", "inset-inline-start": "0" }).style({ translate: `calc(${((part - 1) * 100).toFixed(3)}% * var(--m-way,1))` }).transition(`translate ${Transitions.complex} linear`);

/** A line that fills: `LinearProgress({ contentDescription: "Uploading", value: 40 })`. Without a value, two pieces of it run along. */
export const LinearProgress = (props: LinearProgressProps): void => {
  const p = { ...props, ...lookFor("linearProgress", props) };
  const { value, valueBuffer, color = "primary", colors = {}, parts = {} } = p;
  const variant = p.variant ?? (value === undefined ? "indeterminate" : valueBuffer === undefined ? "determinate" : "buffer");
  useLinearCss();
  const role = color === "inherit" ? undefined : colorRole(color);
  const { indicator = role?.main ?? "currentColor" } = colors;
  const { track = role && !colors.indicator ? lightDark(withWhite(role.main, 62), withBlack(role.main, 50)) : mix(indicator, 30, "transparent") } = colors;
  const isBuffer = variant === "buffer";
  const isKnown = isBuffer || variant === "determinate";
  const root = Modifier.css({ display: "block", position: "relative", overflow: "hidden", "z-index": "0", "background-color": isBuffer ? "transparent" : track }).height(4)
    .then(forcedShape("rest")).attr("data-m-linear", variant).attrs(progressAttrs(p, isKnown));
  const fill = Modifier.css({ "background-color": indicator }).then(forcedShape("fill"));
  Element("span", { modifier: root.overrideWith(lookModifier({ shape: p.shape, contentPadding: p.contentPadding })).overrideWith(p.modifier) }, () => {
    if (!isKnown) {
      Element("span", { modifier: BASE.then(fill).attr(BAR, "1").overrideWith(parts.bar1) });
      Element("span", { modifier: BASE.then(fill).attr(BAR, "2").overrideWith(parts.bar2) });
      return;
    }
    if (isBuffer) {
      const dots = BASE.css({ width: "100%", "background-image": `radial-gradient(${track} 0%, ${track} 16%, transparent 42%)`, "background-size": "10px 10px", "background-position": "0 -23px" });
      Element("span", { modifier: dots.attr(BAR, "dots").overrideWith(parts.dashed) });
      Element("span", { modifier: filled(partOf(valueBuffer ?? 0, p)).css({ "background-color": track }).then(forcedShape("rest")).overrideWith(parts.bar2) });
    }
    Element("span", { modifier: filled(partOf(value ?? 0, p)).then(fill).overrideWith(parts.bar1) });
  });
};
