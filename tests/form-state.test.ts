import { afterEach, describe, expect, it, vi } from "vitest";
import { flushSync, FormState, mutableStateOf, Rules, ViewModel, type FormOptions, type StandardSchema } from "../src/framework.ts";

interface Phone { number: string; isMain: boolean }
const wait = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));
const make = (options: Partial<FormOptions<{ name: string; email: string; agreed: boolean; address: { city: string }; phones: Phone[]; tags: string[] }>> = {}) =>
  new FormState({
    initial: { name: "", email: "", agreed: false, address: { city: "" }, phones: [{ number: "1", isMain: true }, { number: "2", isMain: false }], tags: ["a", "b"] },
    rules: {
      name: Rules.required("Name?"),
      email: [Rules.required("Email?"), Rules.email("Not an email")],
      agreed: Rules.required("Agree?"),
      "address.city": Rules.length({ min: 3 }, "Too short"),
      phones: Rules.required("One phone, please"),
      "phones.*.number": [Rules.required("Number?"), Rules.pattern(/\d+/, "Digits only")],
    },
    ...options,
  });

afterEach(() => vi.useRealTimers());

it("can check one part, for a form with several steps", async () => {
  const taken = vi.fn(async () => "Taken");
  const form = make({ rules: { name: [Rules.required("Name?"), Rules.async(taken, { delay: 0 } as never)], email: Rules.required("Email?"), "address.city": Rules.required("City?") } });
  expect([await form.validate(["address", "agreed"]), form.errors]).toEqual([false, { "address.city": "City?" }]);
  form.set("address.city", "Bogor");
  expect([await form.validate(["address"]), form.errors, taken.mock.calls.length]).toEqual([true, {}, 0]);
  form.set("name", "Ana");
  expect([await form.validate(["name"]), form.errors]).toEqual([false, { name: "Taken" }]);
  // What was shown before stays.
  expect([await form.validate(["email"]), form.errors]).toEqual([false, { name: "Taken", email: "Email?" }]);
});

describe("rules", () => {
  it("say what is wrong, and let empty fields through unless they are required", () => {
    const says = <V>(rule: (value: V, context: never) => unknown, value: V) => rule(value, { sibling: () => "secret" } as never) || null;
    expect([undefined, null, "", "  ", false, []].map((v) => says(Rules.required("x"), v))).toEqual(Array(6).fill("x"));
    expect([0, "a", true, [1]].map((v) => says(Rules.required("x"), v))).toEqual(Array(4).fill(null));
    expect(["", "ab", "👍👍👍", "abcdef"].map((v) => says(Rules.length({ min: 3, max: 5 }, "x"), v))).toEqual([null, "x", null, "x"]);
    expect([null, "", 0, "5", 11, "abc"].map((v) => says(Rules.range({ min: 1, max: 10 }, "x"), v))).toEqual([null, null, "x", null, "x", "x"]);
    expect(["", "12", "12a", "a12"].map((v) => says(Rules.pattern(/\d+/g, "x"), v))).toEqual([null, null, "x", "x"]);
    expect(["", "a@b.co", " a@b.co ", "a@b", "a b@c.co", "a@b..co"].map((v) => says(Rules.email("x"), v))).toEqual([null, null, null, "x", "x", "x"]);
    expect(["secret", "other"].map((v) => says(Rules.matches("password", "x"), v))).toEqual([null, "x"]);
  });
});

describe("FormState", () => {
  it("shows an error after leaving a field, and follows every change from then on", () => {
    const form = make();
    const { onValueChange, onBlur } = form.field("email");
    onValueChange("a");
    expect([form.field("email").value, form.field("email").error, form.isValid]).toEqual(["a", null, false]);
    onBlur();
    expect([form.field("email").error, form.field("email").invalid]).toEqual(["Not an email", true]);
    onValueChange("a@b.co");
    expect(form.field("email").error).toBeNull();
    onValueChange("");
    expect(form.errors).toEqual({ email: "Email?" });
  });

  it("can show errors with the first change, or only after sending", async () => {
    const early = make({ showErrors: "change" });
    early.set("email", "a");
    expect(early.errors).toEqual({ email: "Not an email" });
    const late = make({ showErrors: "submit" });
    late.set("email", "a");
    late.leave("email");
    late.set("agreed", true);
    late.set("agreed", false);
    expect(late.errors).toEqual({});
    expect(await late.submit()).toBe(false);
    expect(late.errors).toEqual({ name: "Name?", email: "Not an email", agreed: "Agree?" });
    late.set("name", "Ada");
    expect(late.errors.name).toBeUndefined();
  });

  it("gives checkboxes their own props, and knows what is required", () => {
    const form = make();
    const props = form.field("agreed");
    expect(props).toMatchObject({ name: "agreed", checked: false, required: true, error: null });
    expect("required" in form.field("address.city")).toBe(false);
    props.onCheckedChange(true);
    props.onCheckedChange(false);
    expect(form.field("agreed").error).toBe("Agree?");
  });

  it("sends once, with what changed, and is unchanged afterwards", async () => {
    const onSubmit = vi.fn(async () => { await wait(); });
    const form = make({ onSubmit });
    expect(await form.submit()).toBe(false);
    expect([onSubmit.mock.calls.length, form.isSubmitting]).toEqual([0, false]);
    form.set("name", "Ada");
    form.set("email", "ada@b.co");
    form.set("agreed", true);
    form.set("address.city", "Paris");
    expect([form.isValid, form.isChanged, form.changes]).toEqual([true, true, { name: "Ada", email: "ada@b.co", agreed: true, address: { city: "Paris" } }]);
    const sent = form.submit();
    expect([form.isSubmitting, await form.submit()]).toEqual([true, false]);
    expect(await sent).toBe(true);
    expect(onSubmit).toHaveBeenCalledOnce();
    expect(onSubmit.mock.calls[0]).toMatchObject([{ name: "Ada", phones: [{ number: "1" }, { number: "2" }] }, { changes: { address: { city: "Paris" } } }]);
    expect([form.isSubmitting, form.isChanged, form.changes]).toEqual([false, false, {}]);
  });

  const fill = (form: ReturnType<typeof make>) => {
    form.set("name", "Ada");
    form.set("email", "ada@b.co");
    form.set("agreed", true);
  };

  it("puts errors of the server back on their fields, also when an item moved meanwhile", async () => {
    const form = make({ onSubmit: async () => { await wait(5); return { errors: { email: "Taken", "phones[1].number": "Unknown", nowhere: "Try later", "": "Sorry." } }; } });
    fill(form);
    const sent = form.submit();
    await wait();
    form.list("phones").move(1, 0);
    expect(await sent).toBe(false);
    expect([form.errors, form.error]).toEqual([{ email: "Taken", "phones.0.number": "Unknown" }, "Try later Sorry."]);
    form.set("email", "ada@c.co");
    expect([form.errors, form.error]).toEqual([{ "phones.0.number": "Unknown" }, null]);
    // The same value again: the server decides, not the old answer.
    form.updateOptions({ onSubmit: () => {} });
    expect(await form.submit()).toBe(true);
  });

  it("does not take the answer of a server for errors, and is ready again when sending fails", async () => {
    const form = make({ onSubmit: async () => ({ id: 7, email: "ada@b.co" }) });
    fill(form);
    expect(await form.submit()).toBe(true);
    const launch = vi.fn((block: (signal: AbortSignal) => Promise<void> | void) => {
      void Promise.resolve(block(new AbortController().signal)).catch((e: Error) => failures.push(e.message));
      return { cancel: () => {} };
    });
    const failures: string[] = [];
    const broken = make({ onSubmit: async () => { throw new Error("offline"); }, scope: { launch } });
    fill(broken);
    expect(await broken.submit()).toBe(false);
    await wait();
    expect([broken.isSubmitting, broken.isChanged, failures]).toEqual([false, true, ["offline"]]);
  });

  it("goes back to the beginning, or to values that were just loaded", () => {
    const form = make();
    form.set("name", "Ada");
    form.leave("email");
    form.reset();
    expect([form.values.name, form.errors, form.isChanged]).toEqual(["", {}, false]);
    form.reset({ ...form.values, name: "Grace" });
    expect([form.field("name").value, form.isChanged]).toEqual(["Grace", false]);
    form.set("name", "Ada");
    form.reset();
    expect(form.values.name).toBe("Grace");
    form.set("name", "Ada");
    form.markSaved();
    expect([form.isChanged, form.info("name")]).toEqual([false, { value: "Ada", error: null, isTouched: false, isChanged: false, isChecking: false }]);
  });

  it("checks a field again when another one changes", () => {
    const form = new FormState({
      initial: { password: "", again: "", from: 1, to: 5 },
      rules: {
        again: Rules.matches("password", "Not the same"),
        to: (to, { values }) => to < values.from && `Not before ${values.from}`,
      },
    });
    form.set("password", "abc");
    form.set("again", "abc");
    form.leave("again");
    form.leave("to");
    expect(form.errors).toEqual({});
    form.set("password", "abcd");
    form.set("from", 9);
    expect(form.errors).toEqual({ again: "Not the same", to: "Not before 9" });
  });

  it("asks for texts again when they are functions, and takes rules in another language", () => {
    const language = mutableStateOf("en");
    const form = new FormState({ initial: { name: "" }, rules: { name: Rules.required(() => (language.value === "en" ? "Name?" : "Nama?")) } });
    form.leave("name");
    expect(form.field("name").error).toBe("Name?");
    language.value = "id";
    expect(form.field("name").error).toBe("Nama?");
    form.updateOptions({ rules: { name: Rules.required("Nom ?") } });
    expect(form.field("name").error).toBe("Nom ?");
  });
});

describe("lists in a form", () => {
  it("keep errors, and everything else, with the item they belong to", () => {
    const form = make();
    const phones = form.list("phones");
    const [first, second] = phones.items;
    second.field("number").onValueChange("x");
    second.field("number").onBlur();
    expect(form.errors).toEqual({ "phones.1.number": "Digits only" });
    second.moveTo(0);
    expect([form.errors, second.index, phones.items[0] === second, second.field("number").name]).toEqual([{ "phones.0.number": "Digits only" }, 0, true, "phones.0.number"]);
    phones.add({ number: "", isMain: false }, 0);
    expect([form.errors, form.values.phones.map((p) => p.number)]).toEqual([{ "phones.1.number": "Digits only" }, ["", "x", "1"]]);
    second.remove();
    phones.add({ number: "y", isMain: false });
    expect([form.errors, new Set(phones.items.map((x) => x.id)).size, phones.items.some((x) => x.id === second.id), first.index]).toEqual([{}, 3, false, 1]);
    expect(phones.error).toBeNull();
    for (const _ of [1, 2, 3]) phones.remove(0);
    expect([phones.size, phones.error, form.errors]).toEqual([0, "One phone, please", { phones: "One phone, please" }]);
  });

  it("can hold plain values, and lists in lists", () => {
    const form = make();
    const [, b] = form.list("tags").items;
    b.field().onValueChange("c");
    expect([form.values.tags, form.field("tags.1").value, form.field("tags").value]).toEqual([["a", "c"], "c", ["a", "c"]]);
    const orders = new FormState({ initial: { orders: [{ items: [{ name: "" }] }, { items: [{ name: "x" }, { name: "" }] }] }, rules: { "orders.*.items.*.name": Rules.required("Name?") } });
    const [one, two] = orders.list("orders").items;
    two.list("items").items[1].field("name").onBlur();
    two.moveTo(0);
    two.list("items").move(1, 0);
    expect(orders.errors).toEqual({ "orders.0.items.0.name": "Name?" });
    one.at("items.0").field("name").onBlur();
    expect(Object.keys(orders.errors)).toEqual(["orders.0.items.0.name", "orders.1.items.0.name"]);
  });

  it("takes a list that is replaced as a whole", () => {
    const form = make();
    form.set("phones", [{ number: "7", isMain: true }, { number: "8", isMain: false }, { number: "9", isMain: false }]);
    expect(form.list("phones").items.map((x) => x.value.number)).toEqual(["7", "8", "9"]);
    form.set("phones", []);
    expect(form.list("phones").size).toBe(0);
  });
});

describe("async rules", () => {
  const taken = () => {
    const answers: { name: string; signal: AbortSignal; answer: (message: string | null) => void }[] = [];
    const form = new FormState({
      initial: { name: "" },
      rules: { name: [Rules.required("Name?"), Rules.async((name, { signal }) => new Promise((answer) => { answers.push({ name, signal, answer }); }), { delay: 300 })] },
    });
    return { form, answers };
  };

  it("wait for a pause, and an old answer counts for nothing", async () => {
    vi.useFakeTimers();
    const { form, answers } = taken();
    form.set("name", "a");
    await vi.advanceTimersByTimeAsync(500);
    expect(answers).toHaveLength(0);
    form.leave("name");
    await vi.advanceTimersByTimeAsync(200);
    form.set("name", "ab");
    await vi.advanceTimersByTimeAsync(299);
    expect([answers.length, form.isChecking]).toEqual([0, true]);
    await vi.advanceTimersByTimeAsync(1);
    expect(answers.map((a) => a.name)).toEqual(["ab"]);
    form.set("name", "abc");
    expect(answers[0].signal.aborted).toBe(true);
    await vi.advanceTimersByTimeAsync(300);
    answers[0].answer("Old");
    answers[1].answer("Taken");
    await vi.advanceTimersByTimeAsync(0);
    expect([form.errors, form.isChecking]).toEqual([{ name: "Taken" }, false]);
    form.set("name", "");
    expect([form.errors, form.isChecking]).toEqual([{ name: "Name?" }, false]);
  });

  it("are asked right away when the form is sent, and only once for the same value", async () => {
    const { form, answers } = taken();
    const onSubmit = vi.fn();
    form.updateOptions({ onSubmit });
    form.set("name", "ada");
    const sent = form.submit();
    await wait(5);
    expect([answers.length, form.isSubmitting]).toEqual([1, true]);
    answers[0].answer(null);
    expect([await sent, onSubmit.mock.calls.length]).toEqual([true, 1]);
    form.leave("name");
    await form.submit();
    expect(answers).toHaveLength(1);
  });

  it("leave a failed question to the server", async () => {
    const failures: unknown[] = [];
    const scope = { launch: (block: (signal: AbortSignal) => Promise<void> | void) => { void Promise.resolve(block(new AbortController().signal)).catch((e: unknown) => failures.push(e)); return { cancel: () => {} }; } };
    const onSubmit = vi.fn();
    const form = new FormState({ initial: { name: "a" }, rules: { name: Rules.async(async () => { throw new Error("offline"); }) }, onSubmit, scope });
    expect([await form.submit(), onSubmit.mock.calls.length, failures.length]).toEqual([true, 1, 1]);
  });

  it("end with the ViewModel", async () => {
    let signal!: AbortSignal;
    class SignUp extends ViewModel {
      readonly form = new FormState({
        initial: { name: "" }, rules: { name: Rules.required("Name?") }, scope: this.viewModelScope,
        onSubmit: (_, context) => { signal = context.signal; return new Promise(() => {}); },
      });
    }
    const vm = new SignUp();
    vm.form.set("name", "Ada");
    void vm.form.submit();
    await wait();
    vm.clear();
    expect(signal.aborted).toBe(true);
  });
});

describe("a schema", () => {
  type Input = { email: string; age: string; phones: { number: string }[] };
  type Output = { email: string; age: number };
  const schema = (isSlow = false): StandardSchema<Input, Output> => ({
    "~standard": {
      version: 1, vendor: "test",
      validate: (value) => {
        const { email, age, phones } = value as Input;
        const issues = [
          ...(email.includes("@") ? [] : [{ message: "Email?", path: ["email"] }]),
          ...phones.flatMap(({ number }, i) => (number ? [] : [{ message: "Number?", path: [{ key: "phones" }, i, { key: "number" }] }])),
          ...(age === "0" ? [{ message: "Come back later." }] : []),
        ];
        const result = issues.length ? { issues } : { value: { email, age: Number(age) } };
        return isSlow ? Promise.resolve(result) : result;
      },
    },
  });
  const initial = { email: "", age: "30", phones: [{ number: "" }] };

  it.each([false, true])("puts its issues on the fields, and gives what it makes of the values (slow: %s)", async (isSlow) => {
    const onSubmit = vi.fn();
    const form = new FormState({ initial, schema: schema(isSlow), onSubmit });
    form.leave("email");
    await wait(isSlow ? 450 : 0);
    expect(form.errors).toEqual({ email: "Email?" });
    expect(await form.submit()).toBe(false);
    expect(form.errors).toEqual({ email: "Email?", "phones.0.number": "Number?" });
    form.set("email", "a@b.co");
    form.set("phones.0.number", "1");
    form.set("age", "0");
    expect([await form.submit(), form.error]).toEqual([false, "Come back later."]);
    form.set("age", "31");
    expect([await form.submit(), form.error]).toEqual([true, null]);
    expect(onSubmit.mock.calls[0][0]).toEqual({ email: "a@b.co", age: 31 });
  });
});

it("types follow the shape of the form", () => {
  const form = make();
  // @ts-expect-error no such field
  form.field("mail");
  // @ts-expect-error a list has numbers
  form.field("phones.first");
  // @ts-expect-error not a text
  expect(() => form.set("agreed", "yes")).not.toThrow();
  const city: string = form.field("address.city").value;
  const isMain: boolean = form.field("phones.0.isMain").checked;
  expect([city, isMain]).toEqual(["", true]);
  new FormState({
    initial: { a: 1 },
    // @ts-expect-error a rule for something that is not there
    rules: { b: Rules.required("x") },
  });
  flushSync();
});
