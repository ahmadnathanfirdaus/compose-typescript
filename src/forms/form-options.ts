import type { FormScope } from "./async-checks.ts";
import type { RulePath, ValueAt } from "./form-path.ts";
import type { AnyRule, FormMessage } from "./form-rules.ts";
import type { StandardSchema } from "./standard-schema.ts";

/** By path, or with a star for every item of a list: { email: Rules.email("..."), "phones.*.number": [...] }. */
export type FormRules<T> = { readonly [P in RulePath<T>]?: AnyRule<ValueAt<T, P>, T> | readonly AnyRule<ValueAt<T, P>, T>[] };
/** Messages by path. "" is for the whole form. */
export type FormErrors = Readonly<Record<string, FormMessage | null | undefined>>;
export interface SubmitResult {
  errors?: FormErrors | null;
}
/** Only what is different from the beginning. A list is there as a whole when anything in it changed. */
export type FormChanges<T> = T extends readonly unknown[] | Date | Blob ? T : T extends object ? { [K in keyof T]?: FormChanges<T[K]> } : T;

export interface SubmitContext<T> {
  /** Aborted when the screen closes. */
  signal: AbortSignal;
  changes: FormChanges<T>;
}
export interface FormOptions<T, Out = T> {
  /** What the fields begin with. Its shape is the shape of the form, so say what a list holds: `phones: [] as Phone[]`. */
  initial: T;
  rules?: FormRules<NoInfer<T>>;
  /** Of any library that follows Standard Schema. onSubmit gets what it makes out of the values. */
  schema?: StandardSchema<any, Out>;
  /**
   * Called when nothing is wrong. Give back `{ errors: { email: "This one is taken." } }` for what the server found, and
   * it is shown at the fields. Without errors, the values count as saved.
   */
  onSubmit?: ((values: Out, context: SubmitContext<T>) => SubmitResult | undefined | Promise<SubmitResult | undefined>) | ((values: Out, context: SubmitContext<T>) => void);
  /**
   * When the first error of a field shows: once somebody "leave"s it, at the first "change", or not before "submit".
   * From then on it follows every change. Leaving is the default.
   */
  showErrors?: "leave" | "change" | "submit";
  /** Read aloud after sending with mistakes, e.g. (errors) => `${errors.length} fields need another look.` */
  errorSummary?: (errors: readonly { path: string; message: string }[]) => string;
  /** viewModelScope, for a form in a ViewModel. It cancels async rules and onSubmit when the screen closes. */
  scope?: FormScope;
}
/** What a form keeps for a reload. */
export interface SavedForm<T> {
  values: T;
  touched: readonly string[];
}
