import { rememberCoroutineScope } from "../runtime/effects.ts";
import { rememberSaveable } from "../saveable/remember-saveable.ts";
import type { Saver } from "../saveable/saver.ts";
import { readAt, segmentsOf, writeAt, type FieldPath } from "./form-path.ts";
import type { FormOptions, SavedForm } from "./form-options.ts";
import { FormState } from "./form-state.ts";

export interface FormSaving<T> {
  /** Fields that must not be kept, such as passwords: what is kept is not encrypted. */
  except?: readonly FieldPath<T>[];
  /** For values that do not survive JSON. */
  saver?: Saver<T, any>;
}
export interface RememberFormOptions<T, Out = T> extends Omit<FormOptions<T, Out>, "scope"> {
  /** Keeps what people typed through a reload, and for when they come back with the back button. See rememberSaveable(). */
  saveable?: boolean | FormSaving<NoInfer<T>>;
}

const saverFor = <T, Out>(options: RememberFormOptions<T, Out>): Saver<FormState<T, Out>, any> => {
  const { saveable = false, initial } = options;
  if (!saveable) return { save: () => undefined, restore: () => undefined };
  const { except = [], saver }: FormSaving<T> = saveable === true ? {} : saveable;
  return {
    save: (form) => {
      const { values, touched } = form.save();
      const kept = except.reduce<unknown>((all, path) => writeAt(all, segmentsOf(path), readAt(initial, segmentsOf(path))), values) as T;
      return { values: saver ? saver.save(kept) : kept, touched };
    },
    restore: ({ values, touched }: SavedForm<any>) => {
      const known = (saver ? saver.restore(values) : values) as T | undefined;
      return known === undefined ? undefined : new FormState<T, Out>(options).load({ values: known, touched });
    },
  };
};

/**
 * A form for as long as this composable is shown. For one in a ViewModel, use `new FormState(...)`.
 *
 *   const form = rememberFormState({
 *     initial: { email: "", agreed: false },
 *     rules: { email: Rules.required("Fill this in."), agreed: Rules.required("Please agree first.") },
 *     onSubmit: async (values) => { await api.signUp(values); },
 *   });
 *   Form({ state: form }, () => {
 *     TextField({ label: "Email", type: "email", ...form.field("email") });
 *     Checkbox({ label: "I agree", ...form.field("agreed") });
 *     Button({ type: "submit", loading: form.isSubmitting }, () => Text("Sign up"));
 *   });
 *
 * `initial` counts once. Rules and texts can be others on every run, e.g. in another language.
 */
export const rememberFormState = <T, Out = T>(options: RememberFormOptions<T, Out>): FormState<T, Out> => {
  const scope = rememberCoroutineScope();
  const form = rememberSaveable(() => new FormState<T, Out>({ ...options, scope }), { saver: saverFor(options) });
  const { rules, schema, onSubmit, showErrors, errorSummary } = options;
  form.updateOptions({ rules, schema, onSubmit, showErrors, errorSummary });
  return form;
};
