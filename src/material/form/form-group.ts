import { Element, Modifier, type Content, type WithModifier } from "../../framework.ts";
import { splitArgs, type ContainerWidget } from "../../building-blocks/index.ts";
import { lookFor, lookModifier } from "../look/customize.ts";
import { isEnabledHere, provideEnabled } from "./enabled.ts";
import { GroupFrame, type GroupDefaults, type GroupOptions } from "./group-frame.ts";

export interface FormGroupDefaults extends GroupDefaults {}
declare module "../look/customize.ts" {
  interface MaterialComponents { formGroup: FormGroupDefaults }
}
export interface FormGroupProps extends WithModifier, GroupOptions {
  /** The name for screen readers when no `label` is seen. */
  contentDescription?: string;
  /** false switches everything inside off. */
  enabled?: boolean;
}

/**
 * Checkboxes or switches that belong together, below each other or in a `row`, with a name above them and a message below:
 *
 *   FormGroup({ label: "Toppings", error: form.error }, () => {
 *     Checkbox({ label: "Cheese", ...form.field("cheese") });
 *     Checkbox({ label: "Olives", ...form.field("olives") });
 *   });
 */
export const FormGroup: ContainerWidget<FormGroupProps> = (a: FormGroupProps | Content, b?: Content): void => {
  const [props, content] = splitArgs(a, b);
  const p = { ...props, ...lookFor("formGroup", props) };
  const enabled = isEnabledHere(p.enabled);
  GroupFrame(p, enabled, (frame, inside) => {
    Element("fieldset", {
      modifier: frame.overrideWith(lookModifier({ shape: p.shape, contentPadding: p.contentPadding })).then(Modifier.attrs({ "aria-label": p.contentDescription })).overrideWith(p.modifier), attrs: { disabled: !enabled },
    }, inside);
  }, () => provideEnabled(enabled, content!));
};
