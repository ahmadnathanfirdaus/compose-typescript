import { type ElementAnimationSpec } from "../../framework.ts";
import { themeMotion } from "../transitions/theme-motion.ts";

/** What every control can say below itself. Spread `form.field("email")` into it, and `error` comes along. */
export interface ControlMessage {
  /** What is wrong. It marks the control as wrong, and takes the place of `helperText`. Pass null while there is nothing. */
  error?: string | null;
  /** Help that stays below the control. */
  helperText?: string;
  /** How the message comes and goes. The speed of the theme by default, see `Transitions`. null switches the animation off. */
  animationSpec?: ElementAnimationSpec | null;
}

const USUAL = themeMotion("shortest");
/** Internal: null switches it off, and nothing means the theme. */
export const messageMotion = (animationSpec: ControlMessage["animationSpec"]): ElementAnimationSpec | null => (animationSpec === undefined ? USUAL : animationSpec);
/** Internal: whether there is something to read below. */
export const messageOf = ({ error, helperText }: ControlMessage): string | null => error || helperText || null;

/** Internal: only what somebody gave, so nothing takes the place of what a theme says. */
export const onlyGiven = <T extends object>(values: T): Partial<T> => Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined)) as Partial<T>;
