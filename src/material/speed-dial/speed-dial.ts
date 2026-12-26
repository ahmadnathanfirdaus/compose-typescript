import { BasicSpeedDial, CompositionLocalProvider, Modifier, touchTarget, widgetCss, type Content, type ModifierChain, type SpeedDialDirection, type WithModifier } from "../../framework.ts";
import { fabModifier } from "../button/fab.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { ripple } from "../press/ripple.ts";
import type { ColorName } from "../theme/color-roles.ts";
import { createTransition, Transitions, ZIndex } from "../theme/theme.ts";
import { Zoom } from "../transitions/transitions.ts";
import { LocalSpeedDial, SpeedDialIcon, type DialState } from "./speed-dial-icon.ts";

/** The look is that of the button. */
export interface SpeedDialDefaults extends Look<"container" | "content" | "border", "fab" | "actions"> {
  /** Where the actions go. "start" and "end" follow the reading direction. Default: "up" */
  direction?: SpeedDialDirection;
  /** Default: "primary" */
  color?: "default" | "inherit" | ColorName;
  /** false needs a press. Otherwise the mouse only has to be over the button. Default: true */
  opensOnHover?: boolean;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { speedDial: SpeedDialDefaults }
}
export interface SpeedDialProps extends WithModifier, SpeedDialDefaults {
  /** Whether the actions are there. The app keeps it, and changes it in `onOpenChange`. */
  open: boolean;
  /** The mouse, a press, a key, or an action that was chosen. */
  onOpenChange: (open: boolean) => void;
  /** What the button and its actions are for, e.g. "New". */
  contentDescription: string;
  /** Default: `SpeedDialIcon()` */
  icon?: Content;
  /** Takes the button away, e.g. while people scroll down. */
  hidden?: boolean;
}

const LIST = "data-m-dial";
const NEAR = Array.from({ length: 6 }, (_, i) => i + 1);
// One after the other, from the button on, and back in the other direction.
const useDialCss = widgetCss("material-speed-dial", [
  `[${LIST}]{--m-dial-step:0}${NEAR.map((n) => `[${LIST}=open]>:nth-child(${n}){--m-dial-step:${n - 1}}[${LIST}=closed]>:nth-last-child(${n}){--m-dial-step:${n - 1}}`).join("")}`,
  `[${LIST}]>*{--m-dial-delay:calc(${Transitions.shorter} * .15 * var(--m-dial-step))}`,
]);
/** Between the button and the first action. The mouse can cross it. */
const ROOM = { up: { bottom: 16 }, down: { top: 16 }, start: { right: 16 }, end: { left: 16 } } as const;
const PLACEMENT: Record<SpeedDialDirection, DialState["tooltipPlacement"]> = { up: "start", down: "start", start: "top", end: "top" };

/**
 * A floating button that opens three to six actions next to it. Its place comes from the modifier:
 *
 *   SpeedDial({
 *     open: open.value, onOpenChange: (next) => { open.value = next; }, contentDescription: "New",
 *     modifier: Modifier.position("fixed").css({ right: "16px", bottom: "16px" }),
 *   }, () => {
 *     SpeedDialAction({ label: "Photo", icon: () => PhotoIcon(), onClick: addPhoto });
 *     SpeedDialAction({ label: "Note", icon: () => NoteIcon(), onClick: addNote });
 *   });
 */
export const SpeedDial = (props: SpeedDialProps, content: Content): void => {
  const p = { ...props, ...lookFor("speedDial", props) };
  const { open, direction = "up", icon = () => SpeedDialIcon(), hidden, parts = {} } = p;
  useDialCss();
  const state: DialState = { open, tooltipPlacement: PLACEMENT[direction] };
  const inside = (draw: Content) => () => CompositionLocalProvider([LocalSpeedDial.provides(state)], draw);
  const draw = (modifier: ModifierChain | undefined) => BasicSpeedDial({
    expanded: open, onExpandedChange: p.onOpenChange, label: p.contentDescription, direction, opensOnHover: p.opensOnHover, button: inside(icon),
    buttonModifier: Modifier.css({ display: "inline-flex", "align-items": "center", "justify-content": "center", position: "relative", cursor: "pointer" })
      .then(fabModifier({ color: p.color ?? "primary", colors: p.colors, shape: p.shape, textStyle: p.textStyle, contentPadding: p.contentPadding })).css({ "z-index": "auto" }).then(ripple({ centered: true })).then(touchTarget()).overrideWith(parts.fab),
    // It stays until the last action is gone.
    listModifier: Modifier.padding(ROOM[direction]).attr(LIST, open ? "open" : "closed").transition(createTransition("visibility", { duration: "complex" })).overrideWith(parts.actions),
    modifier: Modifier.css({ "z-index": ZIndex.speedDial, width: "fit-content" }).overrideWith(modifier),
  }, inside(content));
  if (hidden === undefined) return draw(p.modifier);
  Zoom(!hidden, () => draw(undefined), { modifier: Modifier.css({ width: "fit-content", "z-index": ZIndex.speedDial }).overrideWith(p.modifier) });
};
