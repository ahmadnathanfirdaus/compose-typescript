import type { Content } from "../../runtime/composer.ts";
import { DisposableEffect } from "../../runtime/effects.ts";
import { remember } from "../../runtime/remember.ts";
import { Element, type WithModifier } from "../../foundation/element.ts";
import { focusFirstError } from "./focus-first-error.ts";

export interface FormProps extends WithModifier {
  onSubmit: () => void;
  label?: string;
}
/**
 * A real <form>, so Enter and autofill work. Validation belongs to the ViewModel. When sending it leaves fields with an
 * error, the first of them gets the focus.
 */
export const Form = (p: FormProps, content: Content): void => {
  const waiting = remember(() => ({ stop: () => {} }));
  Element("form", {
    modifier: p.modifier,
    attrs: { novalidate: true, "aria-label": p.label },
    on: {
      submit: (e) => {
        e.preventDefault();
        waiting.stop();
        p.onSubmit();
        waiting.stop = focusFirstError(e.currentTarget);
      },
    },
  }, content);
  DisposableEffect(waiting, () => () => waiting.stop());
};
