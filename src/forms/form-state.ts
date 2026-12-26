import { structuralEqualityPolicy } from "../runtime/state-policy.ts";
import { derivedStateOf, mutableStateOf, withObserver, type State } from "../runtime/state.ts";
import { ADOPT } from "../saveable/saver.ts";
import { AsyncChecks, type FormScope } from "./async-checks.ts";
import { FieldScope, FormList, FormListItem, type FormFieldInfo, type FormFieldProps } from "./field-scope.ts";
import { changesIn, equivalent, existsIn, plainPath, without, type FormData } from "./form-data.ts";
import type { FormChanges, FormErrors, FormOptions, SavedForm, SubmitResult } from "./form-options.ts";
import { isInside, joinPath, readAt, segmentsOf, writeAt, type FieldPath, type ValueAt } from "./form-path.ts";
import { firstProblem, isAsyncRule, isRequiredRule, textOf, type AnyRule, type FormMessage } from "./form-rules.ts";
import { allPaths, idsOf, keyOfPath, pathOfKey, pathsFor, patternOf } from "./item-ids.ts";
import { messagesOf, SchemaCheck } from "./standard-schema.ts";

/** Without a ViewModel or a composable around it, nothing ends the work. */
const everywhere: FormScope = {
  launch: (block) => {
    const controller = new AbortController();
    void (async () => block(controller.signal))();
    return { cancel: () => controller.abort() };
  },
};
const listed = <R>(rules: R | readonly R[] | undefined): readonly R[] => (rules === undefined ? [] : Array.isArray(rules) ? rules : [rules as R]);

/**
 * The state of a form: values, errors, and sending. It needs no composable, so it can live in a ViewModel:
 *
 *   readonly form = new FormState({
 *     initial: { email: "", phones: [] as Phone[] },
 *     rules: { email: [Rules.required("Fill this in."), Rules.email("This is not an email address.")] },
 *     onSubmit: (values) => this.api.save(values),
 *     scope: this.viewModelScope,
 *   });
 *
 * All values are state. Reading one field runs again only when that field changes.
 */
export class FormState<T, Out = T> {
  private readonly data;
  private readonly options;
  private readonly scope: FormScope;
  private readonly sending = mutableStateOf(false);
  private readonly checks: AsyncChecks;
  private readonly root: FieldScope<T>;
  private readonly memos = new Map<string, State<unknown>>();
  private readonly objects = new Map<string, unknown>();
  private readonly schema = new SchemaCheck();

  constructor(options: FormOptions<T, Out>) {
    const { initial, scope = everywhere } = options;
    this.scope = scope;
    this.options = mutableStateOf(options);
    this.data = mutableStateOf<FormData<T>>({ values: initial, start: initial, ids: {}, touched: new Set(), said: new Map(), checks: new Map(), problem: null });
    this.root = new FieldScope<T>(this, "");
    this.checks = new AsyncChecks(scope, (key, result) => {
      const checks = new Map(this.data.value.checks);
      result ? checks.set(key, result) : checks.delete(key);
      this.change({ checks });
    });
  }

  // What people read

  get values(): T { return this.memo("values", () => this.data.value.values); }
  /** Props for the component that shows a field: TextField({ label: "Email", ...form.field("email") }). */
  field<P extends FieldPath<T>>(path: P): FormFieldProps<ValueAt<T, P>> { return this.root.field(path); }
  info<P extends FieldPath<T>>(path: P): FormFieldInfo<ValueAt<T, P>> { return this.root.info(path); }
  /** The items of a list, and what can be done with them. */
  list<P extends FieldPath<T>>(path: P) { return this.root.list(path); }
  /** A part of the form, for a composable that only knows this part. */
  at<P extends FieldPath<T>>(path: P): FieldScope<ValueAt<T, P>> { return this.root.at(path); }

  /** The errors that are shown now, by path. */
  get errors(): Readonly<Record<string, string>> {
    return this.memo("errors", () => this.problems(true));
  }
  /** What is wrong with the form as a whole, e.g. that the server did not take it. */
  get error(): string | null {
    return this.memo("error", () => {
      const own = this.data.value.problem ?? this.schemaMessages()[""];
      const isShown = this.data.value.problem !== null || this.data.value.touched.has("");
      return own && isShown ? textOf(own) : null;
    });
  }
  /** Whether nothing is wrong, also in fields that show no error yet. Async rules that did not run yet are not counted. */
  get isValid(): boolean {
    return this.memo("valid", () => !Object.keys(this.problems(false)).length && !this.schemaMessages()[""]);
  }
  get isChanged(): boolean {
    return this.memo("changed", () => !equivalent(this.data.value.values, this.data.value.start));
  }
  get changes(): FormChanges<T> {
    return this.memo("changes", () => (this.isSame() ? {} : changesIn(this.data.value.start, this.data.value.values)) as FormChanges<T>);
  }
  get isSubmitting(): boolean { return this.sending.value; }
  /** An async rule has not answered yet. */
  get isChecking(): boolean {
    return this.memo("checking", () => [...this.data.value.checks.values()].some((check) => check.isPending));
  }

  // What people do

  /** Changes a field from the code, the same way as if somebody typed it. */
  set<P extends FieldPath<T>>(path: P, value: ValueAt<T, P>): void {
    const key = this.keyNow(path);
    if (key !== null) this.write(key, value);
  }
  /** Somebody is done with a field. Form and the fields call it. */
  leave(path: string): void {
    const key = this.keyNow(path);
    if (key !== null && (existsIn(this.data.value.values, path) || this.memos.has(`props:${key}`))) this.leaveKey(key);
  }
  /**
   * Shows everything that is wrong, and asks the async rules. true when nothing is. With paths only these fields, and what is in them,
   * for a form with several steps: `if (await form.validate(["name", "address"])) step.value++`.
   */
  async validate(paths?: readonly FieldPath<T>[]): Promise<boolean> {
    const counts = paths && ((path: string) => paths.some((own) => path === own || path.startsWith(`${own}.`)));
    this.touchAll(counts);
    const isRight = await this.askEverything(new AbortController().signal, counts);
    return counts ? !this.wrongPaths.some(counts) : isRight;
  }
  /** Checks everything, and calls onSubmit when nothing is wrong. false when something is, or while it is being sent already. */
  submit(): Promise<boolean> {
    if (this.sending.value) return Promise.resolve(false);
    // The server looks at the same values again.
    this.change({ said: new Map(), problem: null });
    this.touchAll();
    if (this.hasProblem()) return Promise.resolve(false);
    this.sending.value = true;
    return new Promise((resolve) => {
      this.scope.launch(async (signal) => {
        let isSent = false;
        try {
          isSent = await this.send(signal);
        } finally {
          this.sending.value = false;
          resolve(isSent);
        }
      });
    });
  }
  /** Shows messages at their fields until those change, e.g. from a server. A path that no field has is about the whole form. */
  setErrors(errors: FormErrors): void { this.take(errors, this.data.value); }

  /** Back to the beginning, or to other values, such as those that were just loaded. */
  reset(values: T = this.data.value.start): void {
    this.checks.stopAll();
    this.forget(() => true);
    this.data.value = { values, start: values, ids: {}, touched: new Set(), said: new Map(), checks: new Map(), problem: null };
  }
  /** The values of now are the new beginning, so nothing counts as changed. Sending does this by itself. */
  markSaved(): void { this.change({ start: this.data.value.values }); }

  /** Another language, or rules that depend on something else. */
  updateOptions(options: Omit<FormOptions<T, Out>, "initial" | "scope">): void {
    // Also called while composing, which must not count as reading them.
    withObserver(null, () => { this.options.value = { ...this.options.value, ...options }; });
  }

  save(): SavedForm<T> {
    const { values, touched, ids } = this.data.value;
    return { values, touched: [...touched].flatMap((key) => pathOfKey(values, ids, key) ?? []) };
  }
  load({ values, touched }: SavedForm<T>): this {
    this.change({ values, ids: {}, touched: new Set(touched.flatMap((path) => keyOfPath(values, {}, path) ?? [])) });
    return this;
  }
  [ADOPT](restored: FormState<T, Out>): void { this.load(restored.save()); }

  // For Form

  get wrongPaths(): readonly string[] { return Object.keys(this.errors); }
  get errorSummary(): string | null {
    const errors = Object.entries(this.errors).map(([path, message]) => ({ path, message }));
    return errors.length ? this.options.value.errorSummary?.(errors) ?? null : null;
  }

  // For the fields. Everything below goes by keys, see item-ids.ts.

  /** Not public. */
  keyIn(scope: string, path: string): string {
    return this.memo(`key:${scope}|${path}`, () => {
      const { values, ids } = this.data.value;
      const before = pathOfKey(values, ids, scope);
      return (before === null ? null : keyOfPath(values, ids, joinPath(before, path))) ?? joinPath(scope, path);
    });
  }
  /** Not public. */
  valueOfKey(key: string): unknown {
    return this.memo(`value:${key}`, () => {
      const path = this.pathNow(key);
      return path === null ? undefined : readAt(this.data.value.values, segmentsOf(path));
    });
  }
  /** Not public. The same object for as long as nothing about the field changes, so the others can be skipped. */
  propsOf(key: string): object {
    let last: object | null = null;
    return this.memo(`props:${key}`, () => {
      const path = this.pathNow(key);
      // The item is gone, and what showed it is about to go.
      if (path === null && last) return last;
      const value = path === null ? undefined : readAt(this.data.value.values, segmentsOf(path));
      const error = this.shownError(key);
      const { change, leave } = this.actionsOf(key);
      return (last = {
        name: path ?? key, error, invalid: error !== null, onBlur: leave,
        ...(typeof value === "boolean" ? { checked: value, onCheckedChange: change } : { value, onValueChange: change }),
        ...(this.rulesOf(key).some(isRequiredRule) && { required: true }),
      });
    });
  }
  /** Not public. */
  infoOf(key: string): FormFieldInfo<unknown> {
    return this.memo(`info:${key}`, () => {
      const { values, start, touched, checks } = this.data.value;
      const path = this.pathNow(key);
      const segments = segmentsOf(path ?? "");
      const value = path === null ? undefined : readAt(values, segments);
      return { value, error: this.shownError(key), isTouched: touched.has(key), isChanged: !equivalent(value, readAt(start, segments)), isChecking: checks.get(key)?.isPending ?? false };
    });
  }
  /** Not public. */
  scopeOf(key: string): FieldScope<unknown> { return this.object(`scope:${key}`, () => new FieldScope(this, key)); }
  /** Not public. */
  listOf(key: string): FormList<unknown> { return this.object(`list:${key}`, () => new FormList(this, key)); }
  /** Not public. */
  itemsOf(listKey: string): readonly FormListItem<unknown>[] {
    return this.memo(`items:${listKey}`, () => this.idsIn(listKey).map((id) => this.object(`item:${listKey}.#${id}`, () => new FormListItem(this, listKey, id))));
  }
  /** Not public. */
  indexIn(listKey: string, id: number): number { return this.memo(`index:${listKey}.#${id}`, () => this.idsIn(listKey).indexOf(id)); }

  /** Not public. */
  addItem(listKey: string, item: unknown, index: number): void {
    this.editList(listKey, (items, ids) => {
      // Never the number of an item that was there before, so nothing of that one is found here.
      this.lastId = Math.max(this.lastId, ...ids) + 1;
      return [items.toSpliced(index, 0, item), ids.toSpliced(index, 0, this.lastId)];
    });
  }
  private lastId = -1;
  /** Not public. */
  removeItem(listKey: string, index: number): void {
    const id = this.idsIn(listKey)[index];
    if (id === undefined) return;
    this.lastId = Math.max(this.lastId, id);
    this.editList(listKey, (items, ids) => [items.toSpliced(index, 1), ids.toSpliced(index, 1)]);
    const isGone = (key: string) => isInside(key, `${listKey}.#${id}`);
    this.checks.stopAll(isGone);
    this.forget(isGone);
    const { touched, said, ids } = this.data.value;
    this.change({
      touched: new Set([...touched].filter((key) => !isGone(key))), said: without(said, isGone), ids: Object.fromEntries(Object.entries(ids).filter(([key]) => !isGone(key))),
    });
  }
  /** Not public. */
  moveItem(listKey: string, from: number, to: number): void {
    const count = this.idsIn(listKey).length;
    const target = Math.max(0, Math.min(count - 1, to));
    if (from < 0 || from >= count || from === target) return;
    const moved = <V>(all: readonly V[]): V[] => all.toSpliced(from, 1).toSpliced(target, 0, all[from]);
    this.editList(listKey, (items, ids) => [moved(items), moved(ids)]);
  }

  // Inside

  private change(change: Partial<FormData<T>>): void { this.data.value = { ...this.data.value, ...change }; }
  private memo<V>(name: string, calculation: () => V): V {
    let state = this.memos.get(name);
    if (!state) this.memos.set(name, (state = derivedStateOf<unknown>(calculation, structuralEqualityPolicy())));
    return state.value as V;
  }
  private object<V>(name: string, create: () => V): V {
    if (!this.objects.has(name)) this.objects.set(name, create());
    return this.objects.get(name) as V;
  }
  /** What was kept for fields that are gone. */
  private forget(isGone: (key: string) => boolean): void {
    for (const kept of [this.memos, this.objects]) {
      for (const name of [...kept.keys()]) {
        const at = name.indexOf(":");
        if (at >= 0 && isGone(name.slice(at + 1).split("|")[0])) kept.delete(name);
      }
    }
  }

  private keyNow(path: string): string | null { return keyOfPath(this.data.value.values, this.data.value.ids, plainPath(path)); }
  private pathNow(key: string): string | null { return pathOfKey(this.data.value.values, this.data.value.ids, key); }
  private isSame(): boolean { return equivalent(this.data.value.values, this.data.value.start); }
  private idsIn(listKey: string): readonly number[] {
    const { values, ids } = this.data.value;
    const path = pathOfKey(values, ids, listKey);
    const items = path === null ? undefined : readAt(values, segmentsOf(path));
    return Array.isArray(items) ? idsOf(ids, listKey, items.length) : [];
  }
  private rulesOf(key: string): readonly AnyRule[] {
    return listed((this.options.value.rules as Record<string, AnyRule | readonly AnyRule[]> | undefined)?.[patternOf(key)]);
  }

  private schemaMessages(): Record<string, string> { return this.schema.messages(this.options.value.schema, this.data.value.values); }

  private problemAt(key: string, path: string): FormMessage | null {
    const { values, checks, said } = this.data.value;
    const now = firstProblem(this.rulesOf(key), values, path) ?? this.schemaMessages()[path];
    if (now) return now;
    const value = readAt(values, segmentsOf(path));
    const answers = [checks.get(key), said.get(key)];
    return answers.find((answer) => answer?.message && Object.is(answer.value, value))?.message ?? null;
  }
  private shownError(key: string): string | null {
    const path = this.data.value.touched.has(key) ? this.pathNow(key) : null;
    const problem = path === null ? null : this.problemAt(key, path);
    return problem && textOf(problem);
  }
  /** Everything that is wrong, or only what is shown, in the order of the values. */
  private problems(onlyShown: boolean): Record<string, string> {
    const { values, ids, touched } = this.data.value;
    const patterns = Object.keys(this.options.value.rules ?? {});
    const paths = new Set([...allPaths(values), ...patterns.flatMap((pattern) => pathsFor(values, pattern)), ...Object.keys(this.schemaMessages())]);
    paths.delete("");
    return Object.fromEntries([...paths].flatMap((path) => {
      const key = keyOfPath(values, ids, path);
      const problem = key !== null && (!onlyShown || touched.has(key)) ? this.problemAt(key, path) : null;
      return problem ? [[path, textOf(problem)]] : [];
    }));
  }
  private hasProblem(): boolean { return !this.isValid || this.data.value.problem !== null; }

  private actionsOf(key: string): { change: (value: unknown) => void; leave: () => void } {
    return this.object(`actions:${key}`, () => ({ change: (value) => this.write(key, value), leave: () => this.leaveKey(key) }));
  }
  private write(key: string, value: unknown): void {
    const path = this.pathNow(key);
    if (path === null) return;
    const { values, touched } = this.data.value;
    const { showErrors = "leave" } = this.options.value;
    // There is nothing half-typed about a checkbox.
    const shows = showErrors === "change" || (showErrors === "leave" && typeof value === "boolean");
    this.change({
      values: writeAt(values, segmentsOf(path), value) as T, touched: shows ? new Set(touched).add(key) : touched, problem: null,
    });
    this.ask(key, false);
  }
  private leaveKey(key: string): void {
    if (this.options.value.showErrors === "submit" || this.pathNow(key) === null) return;
    const { touched } = this.data.value;
    if (!touched.has(key)) this.change({ touched: new Set(touched).add(key) });
    this.ask(key, false);
  }
  private touchAll(counts: (path: string) => boolean = () => true): void {
    const { values, ids, touched } = this.data.value;
    const paths = [...allPaths(values), ...Object.keys(this.options.value.rules ?? {}).flatMap((pattern) => pathsFor(values, pattern)), ...Object.keys(this.schemaMessages())];
    this.change({ touched: new Set([...touched, ...paths.filter(counts).flatMap((path) => keyOfPath(values, ids, path) ?? [])]) });
  }

  private editList(listKey: string, edit: (items: readonly unknown[], ids: readonly number[]) => [unknown[], number[]]): void {
    const { values, ids, touched } = this.data.value;
    const path = pathOfKey(values, ids, listKey);
    if (path === null) return;
    const segments = segmentsOf(path);
    const before = (readAt(values, segments) ?? []) as readonly unknown[];
    const [items, nextIds] = edit(before, idsOf(ids, listKey, before.length));
    const shows = this.options.value.showErrors !== "submit";
    this.change({
      values: writeAt(values, segments, items) as T, ids: { ...ids, [listKey]: nextIds }, touched: shows ? new Set(touched).add(listKey) : touched, problem: null,
    });
    this.ask(listKey, false);
  }

  // Async rules

  /** Starts what a field has to wait for. null when nothing is left to wait for. */
  private ask(key: string, isUrgent: boolean): Promise<void> | null {
    const path = this.pathNow(key);
    const { values, touched } = this.data.value;
    const rules = this.rulesOf(key).filter(isAsyncRule);
    let answer: Promise<void> | null = null;
    if (rules.length && path !== null) {
      const isReady = touched.has(key) && !firstProblem(this.rulesOf(key), values, path) && !this.schemaMessages()[path];
      if (isReady) answer = this.checks.start(key, readAt(values, segmentsOf(path)), rules, isUrgent);
      else this.checks.stop(key);
    }
    const schema = this.askSlowSchema(isUrgent);
    return answer && schema ? Promise.all([answer, schema]).then(() => {}) : answer ?? schema;
  }
  private askSlowSchema(isUrgent: boolean): Promise<void> | null {
    const { schema } = this.options.value;
    if (!schema || !this.data.value.touched.size) return null;
    this.schemaMessages();
    if (!this.schema.isSlow) return null;
    const { values } = this.data.value;
    return this.checks.start("", values, [this.schema.asRule(schema, (messages) => this.take(messages, this.data.value, true))], isUrgent);
  }
  /** Until every field has its answer, also those that change meanwhile. */
  private async askEverything(signal: AbortSignal, counts: (path: string) => boolean = () => true): Promise<boolean> {
    while (!signal.aborted) {
      const { values, ids } = this.data.value;
      const patterns = Object.entries(this.options.value.rules ?? {}).filter(([, rules]) => listed(rules as AnyRule).some(isAsyncRule)).map(([pattern]) => pattern);
      const keys = patterns.flatMap((pattern) => pathsFor(values, pattern)).filter(counts).flatMap((path) => keyOfPath(values, ids, path) ?? []);
      const waiting = [...keys.map((key) => this.ask(key, true)), this.askSlowSchema(true)].filter((answer) => answer !== null);
      if (!waiting.length) break;
      await Promise.all(waiting);
    }
    return !signal.aborted && !this.hasProblem();
  }

  // Sending

  private async send(signal: AbortSignal): Promise<boolean> {
    if (!(await this.askEverything(signal))) return false;
    const sent = this.data.value;
    const { schema, onSubmit } = this.options.value;
    let out = sent.values as unknown as Out;
    if (schema) {
      const result = await schema["~standard"].validate(sent.values);
      if (result.issues) {
        this.take(messagesOf(result), sent, true);
        return false;
      }
      out = result.value;
    }
    const result = (await onSubmit?.(out, { signal, changes: this.changes })) as SubmitResult | undefined;
    if (signal.aborted) return false;
    const errors = result?.errors;
    if (errors && Object.values(errors).some(Boolean)) {
      this.take(errors, sent);
      return false;
    }
    // Not what was typed since: that is not saved yet.
    this.change({ start: sent.values });
    return true;
  }
  /** `about` is the form they were found in. Items can have moved since. */
  private take(errors: FormErrors, about: FormData<T>, isFromSchema = false): void {
    const said = new Map([...this.data.value.said].filter(([, { isFromSchema: isOld }]) => !(isFromSchema && isOld)));
    const touched = new Set(this.data.value.touched);
    const others: FormMessage[] = [];
    for (const [given, message] of Object.entries(errors)) {
      if (!message) continue;
      const path = plainPath(given);
      const key = path && existsIn(about.values, path) ? keyOfPath(about.values, about.ids, path) : null;
      if (key === null) {
        others.push(message);
        continue;
      }
      said.set(key, { value: readAt(about.values, segmentsOf(path)), message, isFromSchema });
      if (!isFromSchema) touched.add(key);
    }
    // Before the form was sent, only fields that somebody was in have errors.
    const isEarly = isFromSchema && !touched.has("");
    const problem = others.length && !isEarly ? () => others.map(textOf).join(" ") : this.data.value.problem;
    this.change({ said, touched, problem });
  }
}
