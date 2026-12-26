import { afterEach, describe, expect, it, vi } from "vitest";
import {
  BasicCheckbox, BasicTextField, Element, flushSync, Form, FormState, key, LocalRouter, mutableStateOf, rememberSaveableStateHolder, rememberFormState, rememberUnsavedChangesBlocker, renderComposable, renderToString, Rules, CompositionLocalProvider,
  type Composition, type FormListItem,
} from "../src/framework.ts";
import { Button, Checkbox, RadioGroup, Select, Slider, Switch, Text, TextField } from "../src/ui/index.ts";
import { DatePickerField } from "../src/ui/date/index.ts";
import type { LocalDate } from "../src/date/index.ts";
import { LABELS } from "./date-labels.ts";

let app: Composition | undefined;
let box: HTMLElement;
afterEach(() => {
  app?.dispose();
  app = undefined;
  document.body.replaceChildren();
  vi.useRealTimers();
});
const mount = (content: () => void) => {
  box = document.createElement("div");
  document.body.append(box);
  app = renderComposable(box, content);
};
const $ = <E extends HTMLElement = HTMLInputElement>(selector: string) => box.querySelector<E>(selector)!;
const named = (name: string) => $(`[name="${name}"]`);
const type = (name: string, value: string) => {
  const input = named(name);
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  flushSync();
};
const press = (el: HTMLElement) => {
  el.click();
  flushSync();
};
const wait = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));
const send = async () => {
  $<HTMLFormElement>("form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  await wait();
  flushSync();
};

describe("a form on the page", () => {
  const initial = { email: "", size: "", agreed: false, news: true, volume: 5, day: null as LocalDate | null };
  const rules = { email: [Rules.required("Email?"), Rules.email("Not an email")], size: Rules.required("Size?"), agreed: Rules.required("Agree?"), day: Rules.required("Day?") };
  const SignUp = (onSubmit: (values: typeof initial) => void) => {
    const form = rememberFormState({ initial, rules, onSubmit, errorSummary: (errors) => `${errors.length} fields need another look.` });
    Form({ state: form }, () => {
      TextField({ label: "Email", ...form.field("email") });
      Select({ label: "Size", placeholder: "Choose", options: [{ value: "s", label: "S" }, { value: "l", label: "L" }], ...form.field("size") });
      DatePickerField({ label: "Day", labels: LABELS, locale: "en", today: "2026-12-26", ...form.field("day") });
      Checkbox({ label: "I agree", ...form.field("agreed") });
      Switch({ label: "News", ...form.field("news") });
      Slider({ label: "Volume", ...form.field("volume") });
      Button({ type: "submit" }, () => Text("Send"));
    });
    Element("output", { text: JSON.stringify(form.errors) });
  };
  const errors = () => JSON.parse($("output").textContent!) as Record<string, string>;

  it("connects every kind of field, and sends what they hold", async () => {
    const onSubmit = vi.fn();
    mount(() => SignUp(onSubmit));
    type("email", "a@b.co");
    named("size").value = "l";
    named("size").dispatchEvent(new Event("change", { bubbles: true }));
    press(named("agreed"));
    press(named("news"));
    named("volume").value = "7";
    named("volume").dispatchEvent(new Event("input", { bubbles: true }));
    const day = [...box.querySelectorAll("input")].find((x) => x.closest("label")?.textContent?.includes("Day"))!;
    day.value = "12/24/2026";
    day.dispatchEvent(new Event("input", { bubbles: true }));
    day.dispatchEvent(new Event("blur"));
    flushSync();
    await send();
    expect(onSubmit.mock.calls[0]?.[0]).toEqual({ email: "a@b.co", size: "l", agreed: true, news: false, volume: 7, day: "2026-12-24" });
  });

  it("goes to the first wrong field, and says how many there are", async () => {
    vi.useFakeTimers();
    mount(() => SignUp(() => {}));
    type("email", "a@b.co");
    $<HTMLFormElement>("form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await vi.advanceTimersByTimeAsync(60);
    expect(document.activeElement).toBe(named("size"));
    expect(document.querySelector("body>[role=status]")!.textContent).toBe("3 fields need another look.");
    expect(errors()).toEqual({ size: "Size?", agreed: "Agree?", day: "Day?" });
    expect(named("size").getAttribute("aria-invalid")).toBe("true");
  });

  it("shows what is wrong with a checkbox, a switch, a radio group, and a slider, without making them again", async () => {
    mount(() => {
      const form = rememberFormState({
        initial: { agreed: false, news: false, size: "", volume: 0 },
        rules: { agreed: Rules.required("Agree?"), news: Rules.required("News?"), size: Rules.required("Size?"), volume: (v) => (v ? null : "Volume?") },
      });
      Form({ state: form }, () => {
        Checkbox({ label: "I agree", ...form.field("agreed") });
        Switch({ label: "News", ...form.field("news") });
        RadioGroup({ label: "Size", options: [{ value: "s", label: "S" }], ...form.field("size") });
        Slider({ label: "Volume", ...form.field("volume") });
      });
    });
    const before = ["agreed", "news", "size", "volume"].map(named);
    await send();
    expect(["agreed", "news", "size", "volume"].map(named)).toEqual(before);
    const messages = before.map((input) => {
      const wrong = input.closest("[aria-invalid=true]")!;
      return document.getElementById(wrong.getAttribute("aria-describedby")!)!.textContent;
    });
    expect(messages).toEqual(["Agree?", "News?", "Size?", "Volume?"]);
    press(named("agreed"));
    expect(named("agreed").hasAttribute("aria-invalid")).toBe(false);
    // Its message shrinks first.
    await vi.waitFor(() => { flushSync(); expect(box.textContent).not.toContain("Agree?"); });
  });

  it("goes there when Safari put the focus on the page around the form, and not when it is on something else", async () => {
    mount(() => {
      Element("main", { attrs: { tabindex: "-1" } }, () => SignUp(() => {}));
      Element("button", { attrs: { id: "other" } });
    });
    $("#other").focus();
    await send();
    expect(document.activeElement).toBe($("#other"));
    $("main").focus();
    await send();
    expect(document.activeElement).toBe(named("email"));
  });

  it("finds a wrong checkbox", async () => {
    mount(() => {
      const form = rememberFormState({ initial: { agreed: false }, rules: { agreed: Rules.required("Agree?") } });
      Form({ state: form }, () => Checkbox({ label: "I agree", ...form.field("agreed") }));
    });
    await send();
    expect(document.activeElement).toBe(named("agreed"));
  });

  it("notices when people leave a field, also one that cannot tell, but not between the parts of one", () => {
    mount(() => SignUp(() => {}));
    named("size").focus();
    named("email").focus();
    flushSync();
    expect(errors()).toEqual({ size: "Size?" });
    const day = [...box.querySelectorAll("input")].find((x) => x.closest("label")?.textContent?.includes("Day"))!;
    day.focus();
    flushSync();
    const calendar = box.querySelector<HTMLElement>("[aria-haspopup=dialog]")!;
    calendar.focus();
    flushSync();
    expect(errors()).toEqual({ size: "Size?", email: "Email?" });
    day.focus();
    named("email").focus();
    flushSync();
    expect(errors()).toEqual({ size: "Size?", email: "Email?", day: "Day?" });
  });

  it("empties itself with a button of the type reset", () => {
    mount(() => SignUp(() => {}));
    type("email", "x");
    $<HTMLFormElement>("form").dispatchEvent(new Event("reset", { bubbles: true, cancelable: true }));
    flushSync();
    expect(named("email").value).toBe("");
  });

  it("fits Basic components, and says that they are wrong", async () => {
    mount(() => {
      const form = rememberFormState({ initial: { name: "", agreed: false }, rules: { name: Rules.required("Name?") } });
      Form({ state: form }, () => {
        BasicTextField({ label: "Name", ...form.field("name") });
        BasicCheckbox({ contentDescription: "Agreed", ...form.field("agreed") });
      });
    });
    expect([named("name").required, named("name").getAttribute("aria-invalid")]).toEqual([true, null]);
    await send();
    expect([named("name").getAttribute("aria-invalid"), document.activeElement === named("name")]).toEqual(["true", true]);
    // Nothing that is only for other components ends up in the HTML.
    expect(named("agreed").getAttributeNames().sort()).toEqual(["aria-label", "name", "type"]);
  });

  it("is the same in exported HTML and in the browser", () => {
    const App = () => SignUp(() => {});
    const { html } = renderToString(App);
    box = document.createElement("div");
    box.innerHTML = html;
    document.body.append(box);
    const input = named("email");
    app = renderComposable(box, App);
    expect(named("email")).toBe(input);
  });
});

describe("only what changed runs again", () => {
  it("one field of many, and one row of a list", () => {
    const runs: Record<string, number> = {};
    const Field = (p: { label: string; name: string; value: string; error: string | null; onValueChange: (value: string) => void }) => {
      runs[p.name] = (runs[p.name] ?? 0) + 1;
      Element("input", { attrs: { name: p.name, value: p.value } });
    };
    const Row = (item: FormListItem<{ name: string }>) => {
      runs.row = (runs.row ?? 0) + 1;
      Field({ label: "Item", ...item.field("name") });
    };
    const form = new FormState({
      initial: { a: "", b: "", c: "", items: [{ name: "x" }, { name: "y" }] }, rules: { a: Rules.required("a?"), b: Rules.required("b?"), "items.*.name": Rules.required("n?") },
    });
    const Items = () => {
      runs.items = (runs.items ?? 0) + 1;
      for (const item of form.list("items").items) key(item.id, () => Row(item));
    };
    mount(() => {
      runs.form = (runs.form ?? 0) + 1;
      Field({ label: "A", ...form.field("a") });
      Field({ label: "B", ...form.field("b") });
      Field({ label: "C", ...form.field("c") });
      runs.list = (runs.list ?? 0) + 1;
      Items();
    });
    const since = (change: () => void) => {
      for (const name of Object.keys(runs)) runs[name] = 0;
      change();
      flushSync();
      return Object.fromEntries(Object.entries(runs).filter(([, count]) => count));
    };
    expect(since(() => form.set("a", "1"))).toEqual({ form: 1, list: 1, a: 1 });
    expect(since(() => form.leave("b"))).toEqual({ form: 1, list: 1, b: 1 });
    // Typing in a row stays in that row.
    expect(since(() => form.set("items.1.name", "z"))).toEqual({ row: 1, "items.1.name": 1 });
    expect(since(() => form.leave("items.0.name"))).toEqual({});
    expect(since(() => form.list("items").add({ name: "" }))).toEqual({ items: 1, row: 1, "items.2.name": 1 });
  });
});

describe("rememberFormState", () => {
  it("takes the texts of now, and keeps what was typed", () => {
    let language = "en";
    let rerun = () => {};
    const App = () => {
      const form = rememberFormState({ initial: { name: "" }, rules: { name: Rules.required(language === "en" ? "Name?" : "Nama?") } });
      rerun = () => form.updateOptions({ rules: { name: Rules.required(language === "en" ? "Name?" : "Nama?") } });
      Form({ state: form }, () => TextField({ label: "Name", ...form.field("name") }));
    };
    mount(App);
    type("name", "a");
    type("name", "");
    named("name").focus();
    named("name").blur();
    flushSync();
    expect(box.textContent).toContain("Name?");
    language = "id";
    rerun();
    flushSync();
    expect(box.textContent).toContain("Nama?");
  });
});

describe("a form that is kept", () => {
  it("comes back with what was typed, but for what must not be kept", () => {
    const step = mutableStateOf("form");
    const seen: unknown[] = [];
    mount(() => {
      const holder = rememberSaveableStateHolder();
      holder.SaveableStateProvider(step.value, () => {
        if (step.value !== "form") return Text("away");
        const form = rememberFormState({
          initial: { name: "", password: "", phones: [] as { number: string }[] }, saveable: { except: ["password"] }, rules: { "phones.*.number": Rules.required("Number?") },
        });
        seen.push(form.values);
        Text(JSON.stringify(form.errors));
        Button({ onClick: () => { form.set("name", "Ada"); form.set("password", "secret"); form.list("phones").add({ number: "" }); form.leave("phones.0.number"); } }, () => Text("Fill"));
      });
    });
    press($("button"));
    step.value = "other";
    flushSync();
    step.value = "form";
    flushSync();
    expect(seen.at(-1)).toEqual({ name: "Ada", password: "", phones: [{ number: "" }] });
    expect(box.textContent).toContain('{"phones.0.number":"Number?"}');
  });
});

describe("leaving with unsaved changes", () => {
  it("asks, and lets go once the form was saved", async () => {
    let guard: ((href: string, go: () => void) => void) | null = null;
    const router = { addGuard: (g: typeof guard) => { guard = g; return () => { if (guard === g) guard = null; }; } };
    const went = vi.fn();
    let answer: (result: { errors: Record<string, string> } | undefined) => void = () => {};
    let form!: FormState<{ name: string }>;
    let blocker!: ReturnType<typeof rememberUnsavedChangesBlocker>;
    const App = () => {
      form = rememberFormState({ initial: { name: "" }, onSubmit: () => new Promise<{ errors: Record<string, string> } | undefined>((resolve) => { answer = resolve; }) });
      blocker = rememberUnsavedChangesBlocker(form);
      Text(String(blocker.pending));
    };
    mount(() => CompositionLocalProvider([LocalRouter.provides(router as never)], App));
    expect(guard).toBeNull();
    form.set("name", "Ada");
    flushSync();
    guard!("/away", went);
    flushSync();
    expect([blocker.pending, went.mock.calls.length]).toEqual(["/away", 0]);
    blocker.stay();
    flushSync();
    // As when onSubmit navigates.
    void form.submit();
    await wait();
    guard!("/done", went);
    flushSync();
    expect(blocker.pending).toBeNull();
    answer({ errors: { name: "Taken" } });
    await wait();
    flushSync();
    expect([blocker.pending, went.mock.calls.length]).toEqual(["/done", 0]);
    blocker.stay();
    flushSync();
    void form.submit();
    await wait();
    guard!("/done", went);
    answer(undefined);
    await wait();
    flushSync();
    expect([blocker.pending, went.mock.calls.length]).toEqual([null, 1]);
    flushSync();
    expect(guard).toBeNull();
  });
});
