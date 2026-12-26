import { Element, Modifier, visuallyHidden, type Content, type ModifierChain, type WithModifier } from "../../framework.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { LinearProgress } from "../progress/linear-progress.ts";
import { Colors, createTransition, ZIndex } from "../theme/theme.ts";
import { contrastTextOn } from "../theme/tones.ts";
import { variantModifier } from "../typography/typography.ts";

/** `active` is the dot of the open step, or how far the bar is, and `icon` the other dots. */
export interface MobileStepperDefaults extends Look<"container" | "content" | "active" | "icon", "dots" | "dot" | "progress"> {
  /** Dots, "2 / 6", or a bar for many steps. Default: "dots" */
  variant?: "dots" | "text" | "progress";
  /** At an edge of the screen, or where it is on the page. Default: "bottom" */
  position?: "bottom" | "top" | "static";
  /** For people who cannot see the dots. Default: "Step 2 of 6" */
  stepLabel?: (step: number, steps: number) => string;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { mobileStepper: MobileStepperDefaults }
}
export interface MobileStepperProps extends WithModifier, MobileStepperDefaults {
  /** How many there are. */
  steps: number;
  /** Place of the open step, from 0. */
  activeStep: number;
  /** A Button that goes one step back. */
  backButton?: Content;
  /** A Button that goes on. */
  nextButton?: Content;
}

const placeOf = (position: "bottom" | "top" | "static"): ModifierChain =>
  (position === "static" ? Modifier : Modifier.css({ position: "fixed", left: "0", right: "0", [position]: "0", "z-index": ZIndex.mobileStepper }));

/** A few steps on a phone, between a button back and one that goes on: for a tour, or the photos of a product. */
export const MobileStepper = (props: MobileStepperProps): void => {
  const p = { ...props, ...lookFor("mobileStepper", props) };
  const { steps, activeStep, variant = "dots", position = "bottom", stepLabel = (step, all) => `Step ${step} of ${all}`, colors = {}, parts = {} } = p;
  const { container = Colors.backgroundDefault, content = colors.container && contrastTextOn(colors.container) } = colors;
  const says = stepLabel(Math.min(activeStep + 1, steps), steps);
  let m = variantModifier("body1").css({ display: "flex", "justify-content": "space-between", "align-items": "center", "background-color": container, padding: "8px" }).then(placeOf(position));
  if (position === "bottom") m = m.css({ "padding-bottom": "max(8px, env(safe-area-inset-bottom))" });
  if (content) m = m.color(content);
  Element("div", { modifier: m.overrideWith(lookModifier(p)).overrideWith(p.modifier) }, () => {
    p.backButton?.();
    if (variant === "progress") {
      const value = steps > 1 ? Math.ceil((Math.min(activeStep, steps - 1) / (steps - 1)) * 100) : 100;
      LinearProgress({ variant: "determinate", value, contentDescription: says, modifier: Modifier.width("50%").overrideWith(parts.progress) });
    } else {
      Element("span", { modifier: visuallyHidden, attrs: { role: "status" }, text: says });
      if (variant === "text") Element("span", { attrs: { "aria-hidden": "true" }, text: `${activeStep + 1} / ${steps}` });
      else {
        Element("div", { modifier: Modifier.css({ display: "flex" }).overrideWith(parts.dots), attrs: { "aria-hidden": "true" } }, () => {
          for (let i = 0; i < steps; i++) {
            const color = i === activeStep ? colors.active ?? Colors.primaryText : colors.icon ?? Colors.actionDisabled;
            const dot = Modifier.size(8).css({ "background-color": color, "border-radius": "50%", margin: "0 2px", "forced-color-adjust": "none" }).transition(createTransition("background-color", { duration: "shortest" }));
            Element("div", { modifier: dot.overrideWith(parts.dot) });
          }
        });
      }
    }
    p.nextButton?.();
  });
};
