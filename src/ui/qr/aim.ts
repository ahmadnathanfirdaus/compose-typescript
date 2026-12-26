import { Element, Modifier, mix } from "../../framework.ts";
import type { QrScannerState } from "../../qr/index.ts";
import { Colors, Motion } from "../theme/theme.ts";
import type { QrScannerLook } from "./look.ts";

const over = Modifier.position("absolute", { top: 0, left: 0 }).fillMaxSize().css({ "pointer-events": "none" });
const HIDDEN = { "aria-hidden": "true" };

/** A square of 100 lies in the middle, as large as it fits. The frame is a part of it, and the shade goes far beyond. */
const [FROM, TO, LENGTH, ROUND] = [19, 81, 11, 4];
const CORNERS = [
  `M${FROM} ${FROM + LENGTH}V${FROM + ROUND}a${ROUND} ${ROUND} 0 0 1 ${ROUND} -${ROUND}H${FROM + LENGTH}`,
  `M${TO - LENGTH} ${FROM}H${TO - ROUND}a${ROUND} ${ROUND} 0 0 1 ${ROUND} ${ROUND}V${FROM + LENGTH}`,
  `M${TO} ${TO - LENGTH}V${TO - ROUND}a${ROUND} ${ROUND} 0 0 1 -${ROUND} ${ROUND}H${TO - LENGTH}`,
  `M${FROM + LENGTH} ${TO}H${FROM + ROUND}a${ROUND} ${ROUND} 0 0 1 -${ROUND} -${ROUND}V${TO - LENGTH}`,
].join("");
const INSIDE = TO - FROM - 2 * ROUND;
const SHADE = `M-900 -900H1000V1000H-900zM${FROM + ROUND} ${FROM}h${INSIDE}a${ROUND} ${ROUND} 0 0 1 ${ROUND} ${ROUND}v${INSIDE}a${ROUND} ${ROUND} 0 0 1 -${ROUND} ${ROUND}h-${INSIDE}a${ROUND} ${ROUND} 0 0 1 -${ROUND} -${ROUND}v-${INSIDE}a${ROUND} ${ROUND} 0 0 1 ${ROUND} -${ROUND}z`;

/** Where to aim. Only a help: a code is also found outside of it, as long as it is in the picture. */
export const AimFrame = ({ colors = {}, parts = {} }: QrScannerLook): void => {
  Element("svg", { modifier: over.css({ overflow: "hidden" }), attrs: { ...HIDDEN, viewBox: "0 0 100 100", preserveAspectRatio: "xMidYMid meet" } }, () => {
    Element("path", { modifier: Modifier.css({ fill: colors.scrim ?? mix(Colors.scrim, 70, "transparent"), "fill-rule": "evenodd" }), attrs: { d: SHADE } });
    Element("path", {
      modifier: Modifier.css({ fill: "none", stroke: colors.frame ?? Colors.onSurface, "stroke-width": "3px", "stroke-linecap": "round", "vector-effect": "non-scaling-stroke" }).overrideWith(parts.frame),
      attrs: { d: CORNERS },
    });
  });
};

/** Around every code in view. The one that counts, nearest to the middle, stands out. */
export const FoundMarks = ({ scanner, look: { colors = {}, parts = {} }, isMirrored }: { scanner: QrScannerState; look: QrScannerLook; isMirrored: boolean }): void => {
  const { codes, frameSize } = scanner;
  if (!frameSize) return;
  const color = colors.mark ?? Colors.primary;
  // Cut off at the sides exactly like the picture below it.
  Element("svg", {
    modifier: over.css(isMirrored ? { transform: "scaleX(-1)" } : {}),
    attrs: { ...HIDDEN, viewBox: `0 0 ${frameSize.width} ${frameSize.height}`, preserveAspectRatio: "xMidYMid slice" },
  }, () => {
    codes.forEach(({ corners }, i) => {
      Element("polygon", {
        modifier: Modifier.css({
          fill: i ? "none" : mix(color, 25, "transparent"), stroke: i ? Colors.onSurface : color, "stroke-width": i ? "2px" : "4px", "stroke-linejoin": "round",
          "vector-effect": "non-scaling-stroke",
        }).transition(`opacity ${Motion.fast}`).overrideWith(parts.mark),
        attrs: { points: corners.map(({ x, y }) => `${x},${y}`).join(" ") },
      });
    });
  });
};
