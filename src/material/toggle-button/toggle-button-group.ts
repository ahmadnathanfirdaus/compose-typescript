import { BasicToggleButtonGroup, CompositionLocalProvider, Modifier, px, type Content, type WithModifier } from "../../framework.ts";
import { GROUP, LocalGroup, useJoinedCss, type GroupOrientation } from "../button/joined.ts";
import { isEnabledHere, provideEnabled } from "../form/enabled.ts";
import { lookFor, provideLooks } from "../look/customize.ts";
import { Shape } from "../theme/theme.ts";
import { LocalToggleScope, type ToggleButtonDefaults, type ToggleScope } from "./toggle-button.ts";

export interface ToggleButtonGroupDefaults extends ToggleButtonDefaults {
  /** Default: "horizontal" */
  orientation?: GroupOrientation;
}
declare module "../look/customize.ts" {
  interface MaterialComponents { toggleButtonGroup: ToggleButtonGroupDefaults }
}
interface SharedProps extends WithModifier, ToggleButtonGroupDefaults {
  /** What is being chosen, for screen readers, e.g. "Alignment". */
  contentDescription: string;
  /** false switches all of them off. */
  enabled?: boolean;
}
/** At most one is on. */
export interface ExclusiveToggleButtonGroupProps extends SharedProps {
  exclusive: true;
  /** null when none of them is on. */
  value: string | null;
  /** Gets the new value after a press. */
  onValueChange: (value: string | null) => void;
  required?: false;
}
/** Exactly one is on, so a press never switches the last one off, and the arrow keys choose. */
export interface RequiredToggleButtonGroupProps extends SharedProps {
  /** At most one of them is on. Without it any number can be. */
  exclusive: true;
  /** With `exclusive`: one of them is always on. */
  required: true;
  /** The `value` of the one that is on. With `exclusive` alone it is null when none is, and without it a list. */
  value: string;
  /** Gets the new value after a press. */
  onValueChange: (value: string) => void;
}
/** Any number of them. */
export interface SeveralToggleButtonGroupProps extends SharedProps {
  exclusive?: false;
  value: readonly string[];
  /** Gets the new list after a press. */
  onValueChange: (value: string[]) => void;
}
export type ToggleButtonGroupProps = ExclusiveToggleButtonGroupProps | RequiredToggleButtonGroupProps | SeveralToggleButtonGroupProps;

const scopeOf = (p: ToggleButtonGroupProps): ToggleScope => {
  if (!p.exclusive) return { isOn: (value) => p.value.includes(value), toggle: (value, isOn) => p.onValueChange(isOn ? [...p.value, value] : p.value.filter((x) => x !== value)) };
  if (p.required) return { isOn: (value) => p.value === value, toggle: (value) => { if (value !== p.value) p.onValueChange(value); } };
  return { isOn: (value) => p.value === value, toggle: (value, isOn) => p.onValueChange(isOn ? value : null) };
};

interface ToggleButtonGroup {
  (p: RequiredToggleButtonGroupProps, content: Content): void;
  (p: ExclusiveToggleButtonGroupProps, content: Content): void;
  (p: SeveralToggleButtonGroupProps, content: Content): void;
}
/**
 * ToggleButtons that belong together, joined to one. What they look like is said here for all of them. It is one stop for Tab, and the
 * arrow keys move between them:
 *
 *   ToggleButtonGroup({ exclusive: true, required: true, value, onValueChange, contentDescription: "Alignment" }, () => {
 *     ToggleButton({ value: "left", contentDescription: "Left" }, () => SvgIcon(LEFT));
 *     ToggleButton({ value: "right", contentDescription: "Right" }, () => SvgIcon(RIGHT));
 *   });
 */
export const ToggleButtonGroup: ToggleButtonGroup = (props: ToggleButtonGroupProps, content: Content): void => {
  useJoinedCss();
  const p = { ...props, ...lookFor("toggleButtonGroup", props) } as ToggleButtonGroupProps;
  const { orientation = "horizontal", size, color, fullWidth, disableRipple, shape, textStyle, contentPadding, colors } = p;
  const enabled = isEnabledHere(p.enabled);
  let m = Modifier.css({ display: "inline-flex", "border-radius": px(shape ?? Shape.borderRadius) }).attr(GROUP, orientation);
  if (orientation === "vertical") m = m.css({ "flex-direction": "column" });
  if (fullWidth) m = m.fillMaxWidth();
  BasicToggleButtonGroup({ label: p.contentDescription, selection: p.exclusive && p.required ? "single" : "multiple", modifier: m.overrideWith(p.modifier) }, () => {
    const looks = { toggleButton: { size, color, fullWidth, disableRipple, shape, textStyle, contentPadding, colors } };
    CompositionLocalProvider([LocalGroup.provides(orientation), LocalToggleScope.provides(scopeOf(p))], () => provideEnabled(enabled, () => provideLooks(looks, content)));
  });
};
