import { BasicRadio, BasicRadioGroup, CompositionLocalProvider, compositionLocalOf, Element, Modifier, type Content, type WithModifier } from "../../framework.ts";
import { isEnabledHere, provideEnabled } from "../form/enabled.ts";
import { RADIO_DOT, RADIO_RING } from "../form/glyphs.ts";
import { GroupFrame, type GroupDefaults, type GroupOptions } from "../form/group-frame.ts";
import { SvgIcon } from "../icon/svg-icon.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { createTransition } from "../theme/theme.ts";
import { ChoiceFrame, type ChoiceColors, type ChoiceDefaults, type ChoiceOptions, type ChoiceParts } from "./choice-frame.ts";
import { SwitchBase } from "./switch-base.ts";

const LocalChosen = compositionLocalOf<string>(() => {
  throw new Error("Radio has to be inside a RadioGroup.");
});

/** `checked` is the ring with its dot while it is on, and `unchecked` the ring while it is not. */
export interface RadioDefaults extends Look<ChoiceColors | "unchecked", ChoiceParts | "icon">, ChoiceDefaults {}
export interface RadioGroupDefaults extends GroupDefaults {}
declare module "../look/customize.ts" {
  interface MaterialComponents { radio: RadioDefaults; radioGroup: RadioGroupDefaults }
}
export interface RadioProps extends Omit<ChoiceOptions, "name" | "value" | "required" | "error">, RadioDefaults {
  /** Unique within the group. */
  value: string;
  /** Instead of the ring. */
  icon?: Content;
  /** Instead of the ring with a dot. */
  checkedIcon?: Content;
}

const RING = Modifier.position("relative").css({ display: "flex" });
/** The dot grows out of the middle. */
const Dot = (isOn: boolean): void => SvgIcon(RADIO_DOT, {
  modifier: Modifier.position("absolute").css({ inset: "0", scale: isOn ? "1" : "0" }).transition(createTransition("scale", { duration: "shortest", easing: isOn ? "easeOut" : "easeIn" })),
});

/** One choice of a RadioGroup: `Radio({ value: "small", label: "Small" })`. */
export const Radio = (props: RadioProps): void => {
  const p: RadioProps = { ...props, ...lookFor("radio", props) };
  const isOn = LocalChosen.current === p.value;
  const enabled = isEnabledHere(p.enabled);
  const own = isOn ? p.checkedIcon : p.icon;
  ChoiceFrame(p, enabled, (modifiers) => {
    SwitchBase({ ...p, isOn, isEnabled: enabled, offColor: p.colors?.unchecked }, modifiers, (modifier) => {
      BasicRadio({ value: p.value, enabled, contentDescription: p.contentDescription, modifier });
    }, own ?? (() => Element("span", { modifier: RING.overrideWith(p.parts?.icon) }, () => {
      SvgIcon(RADIO_RING);
      Dot(isOn);
    })));
  });
};

export interface RadioGroupProps extends WithModifier, GroupOptions {
  /** The value of the chosen Radio. "" while nothing is chosen. */
  value: string;
  /** Gets the `value` of the Radio that was chosen. */
  onValueChange: (value: string) => void;
  /** The name for screen readers when no `label` is seen. */
  contentDescription?: string;
  /** Forms send the chosen value under this name. */
  name?: string;
  /** false switches all of them off. Default: true */
  enabled?: boolean;
}

/**
 * Exactly one of a few, with all of them in view:
 *
 *   RadioGroup({ label: "Size", ...form.field("size") }, () => {
 *     Radio({ value: "s", label: "Small" });
 *     Radio({ value: "l", label: "Large" });
 *   });
 */
export const RadioGroup = (props: RadioGroupProps, content: Content): void => {
  const p: RadioGroupProps = { ...props, ...lookFor("radioGroup", props) };
  const enabled = isEnabledHere(p.enabled);
  // One radio button cannot be wrong, only the group, and a plain fieldset has no way to say so.
  const invalid = Modifier.attrs({ ...(p.error && { role: "radiogroup", "aria-invalid": "true" }) });
  GroupFrame(p, enabled, (frame, inside) => {
    BasicRadioGroup({
      value: p.value, onValueChange: p.onValueChange, name: p.name, required: p.required, enabled, label: p.contentDescription ?? (p.error ? p.label : undefined),
      modifier: frame.then(invalid).overrideWith(lookModifier({ shape: p.shape, contentPadding: p.contentPadding })).overrideWith(p.modifier),
    }, inside);
  }, () => provideEnabled(enabled, () => CompositionLocalProvider([LocalChosen.provides(p.value)], content)));
};
