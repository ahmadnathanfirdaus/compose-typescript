import type { FormState } from "./form-state.ts";
import type { FieldPath, ValueAt } from "./form-path.ts";

/** A <select> gives any text and a slider any number, also where fewer are expected. */
type Loose<V> = V extends string ? string : V extends number ? number : V;
type Changes<V> = [NonNullable<V>] extends [boolean]
  ? { checked: V; onCheckedChange: (checked: boolean) => void }
  : { value: V; onValueChange: (value: Loose<V>) => void };

/**
 * What a component needs from a field. Values that are true or false have `checked` and `onCheckedChange`, for a Checkbox
 * or a Switch, and all others `value` and `onValueChange`.
 */
export type FormFieldProps<V> = Changes<V> & {
  /** The path. Also what forms send, and how Form finds the field. */
  name: string;
  /** What is wrong, once it should be shown. */
  error: string | null;
  /** The same for Basic components. */
  invalid: boolean;
  /** true when Rules.required() is one of its rules. */
  required?: boolean;
  onBlur: () => void;
};

export interface FormFieldInfo<V> {
  value: V;
  error: string | null;
  /** Somebody was in it and left, or sent the form. */
  isTouched: boolean;
  /** Not the value it began with. */
  isChanged: boolean;
  /** An async rule has not answered yet. */
  isChecking: boolean;
}

type Item<V> = NonNullable<V> extends readonly (infer I)[] ? I : never;

/** One part of a form: an object in it, or an item of a list. Paths begin there. */
export class FieldScope<S> {
  /** Not public: made by form.at() and form.list(). */
  constructor(protected readonly form: FormState<any, any>, protected readonly scopeKey: string) {}

  get value(): S { return this.form.valueOfKey(this.scopeKey) as S; }

  /** For the component that shows it: TextField({ label: "Email", ...form.field("email") }). */
  field<P extends FieldPath<S>>(path: P): FormFieldProps<ValueAt<S, P>> {
    return this.form.propsOf(this.form.keyIn(this.scopeKey, path)) as FormFieldProps<ValueAt<S, P>>;
  }
  info<P extends FieldPath<S>>(path: P): FormFieldInfo<ValueAt<S, P>> {
    return this.form.infoOf(this.form.keyIn(this.scopeKey, path)) as FormFieldInfo<ValueAt<S, P>>;
  }
  /** The items of a list, and what can be done with them. */
  list<P extends FieldPath<S>>(path: P): FormList<Item<ValueAt<S, P>>> {
    return this.form.listOf(this.form.keyIn(this.scopeKey, path)) as FormList<Item<ValueAt<S, P>>>;
  }
  /** A part of the form for a composable that only knows this part, such as an address. */
  at<P extends FieldPath<S>>(path: P): FieldScope<ValueAt<S, P>> {
    return this.form.scopeOf(this.form.keyIn(this.scopeKey, path)) as FieldScope<ValueAt<S, P>>;
  }
}

/** An item of a list. It stays the same object when it moves. */
export class FormListItem<I> extends FieldScope<I> {
  /** Not public. */
  constructor(form: FormState<any, any>, private readonly listKey: string, /** For key(). */ readonly id: number) {
    super(form, `${listKey}.#${id}`);
  }
  get index(): number { return this.form.indexIn(this.listKey, this.id); }

  /** Without a path for an item that is a value itself, as in a list of texts. */
  override field(): FormFieldProps<I>;
  override field<P extends FieldPath<I>>(path: P): FormFieldProps<ValueAt<I, P>>;
  override field(path: any = ""): any {
    return this.form.propsOf(this.form.keyIn(this.scopeKey, path));
  }
  remove(): void { this.form.removeItem(this.listKey, this.index); }
  /** To another place in its list. */
  moveTo(index: number): void { this.form.moveItem(this.listKey, this.index, index); }
}

/**
 * A list in a form. Errors and everything else about an item move along with it:
 *
 *   const phones = form.list("phones");
 *   for (const phone of phones.items) key(phone.id, () => TextField({ label: "Phone", ...phone.field("number") }));
 */
export class FormList<I> {
  /** Not public: made by form.list(). */
  constructor(private readonly form: FormState<any, any>, private readonly key: string) {}

  /** Reading it runs again when items come, go, or move, but not when somebody types in one. */
  get items(): readonly FormListItem<I>[] { return this.form.itemsOf(this.key) as FormListItem<I>[]; }
  get size(): number { return this.items.length; }
  /** Of the list itself, such as "Add at least one phone". */
  get error(): string | null { return this.form.infoOf(this.key).error; }

  /** At the end, or at `index`. */
  add(item: I, index = Infinity): void { this.form.addItem(this.key, item, index); }
  remove(index: number): void { this.form.removeItem(this.key, index); }
  move(from: number, to: number): void { this.form.moveItem(this.key, from, to); }
}
