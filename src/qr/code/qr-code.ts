import { Element, type WithModifier } from "../../foundation/element.ts";
import { remember } from "../../runtime/remember.ts";
import { Modifier } from "../../style/modifier.ts";
import { warnAboutColors } from "./contrast-check.ts";
import { layOut, type QrLook } from "./qr-layout.ts";

export interface QrCodeProps extends QrLook, WithModifier {
  text: string;
  /** Read by screen readers. Say what the code is for, such as "Code with the link to the menu". */
  contentDescription: string;
}

/**
 * A QR code, as SVG: it is part of the exported HTML, and sharp in every size and in print. Black on white in light and in dark mode,
 * because that is what scanners read best. It is 240px wide unless the modifier says something else.
 *
 * Whoever cannot scan needs another way: put the address next to it as a link.
 */
export const QrCode = (p: QrCodeProps): void => {
  const { text, errorCorrection, quietZone, color, backgroundColor, dots, picture } = p;
  const { side, path, hole, place, colors } = remember(text, errorCorrection, quietZone, color, backgroundColor, dots, picture?.src, picture?.size, () => layOut(p.text, p));
  let modifier = Modifier.width(240).css({ display: "block", "max-width": "100%", height: "auto", "aspect-ratio": "1", "forced-color-adjust": "none" }).then(p.modifier);
  if (import.meta.env.DEV) modifier = modifier.attach({ name: "qr-code-colors", key: `${colors.dark} ${colors.light}`, value: null, setup: warnAboutColors });
  Element("svg", { modifier, attrs: { viewBox: `0 0 ${side} ${side}`, role: "img", "aria-label": p.contentDescription } }, () => {
    Element("rect", { attrs: { width: side, height: side, fill: colors.light } });
    Element("path", { attrs: { d: path, fill: colors.dark, "shape-rendering": dots === "rounded" ? null : "crispEdges" } });
    if (picture && hole) Element("image", { attrs: { href: picture.src, ...place, preserveAspectRatio: "xMidYMid meet" } });
  });
};
