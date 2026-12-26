import { flushSync } from "../../runtime/composer.ts";
import type { FormConnection } from "./form.ts";
import { announce } from "./live-region.ts";

const CONTROL = "input,select,textarea,button,[tabindex]";

const messageOf = (control: HTMLElement): string =>
  (control.getAttribute("aria-describedby") ?? "").split(" ").map((id) => (id && document.getElementById(id)?.textContent) || "").join(" ").trim();

/** false while there is no error yet. `names` are of fields that may not say themselves that they are wrong. */
const focusFirst = (form: HTMLFormElement, names: readonly string[] = [], summary: string | null = null): boolean => {
  const isWrong = (x: HTMLElement) => x.getAttribute("aria-invalid") === "true" || (names.includes(x.getAttribute("name")!) && !x.matches("[type=hidden]"));
  const invalid = [...form.querySelectorAll<HTMLElement>("[aria-invalid=true],[name]")].find((x) => isWrong(x) && !x.matches(":disabled") && x.checkVisibility?.() !== false);
  if (!invalid) return false;
  const active = document.activeElement;
  // While the server was checking, the person may have gone on elsewhere. Something around the form is not elsewhere: Safari gives a
  // button that was clicked no focus, and gives it to the <main> of a page with a skip link.
  if (active && !active.contains(form) && !form.contains(active)) return true;
  const control = invalid.matches(CONTROL) ? invalid : invalid.querySelector<HTMLElement>(CONTROL);
  // Sent with Enter from this very field: nothing moves, so nothing would be read.
  const isThere = control !== null && control === active;
  if (!isThere) control?.focus();
  announce(form, [summary, isThere && messageOf(control)].filter(Boolean).join(" "), "polite");
  return true;
};

/**
 * Takes people who sent a form with mistakes to the first one, where its message is read along with the field. Also
 * when the server finds the mistake a moment later, unless they went on typing meanwhile. The result stops waiting.
 */
export const focusFirstError = (form: HTMLFormElement): (() => void) => {
  flushSync();
  if (!form.isConnected || focusFirst(form)) return () => {};
  const controller = new AbortController();
  const observer = new MutationObserver(() => { if (focusFirst(form)) controller.abort(); });
  observer.observe(form, { subtree: true, attributes: true, attributeFilter: ["aria-invalid"] });
  controller.signal.addEventListener("abort", () => observer.disconnect());
  form.addEventListener("input", () => controller.abort(), { signal: controller.signal });
  return () => controller.abort();
};

/** The same for a form that knows when its answer is there. The result stops waiting. */
export const sendForm = (form: HTMLFormElement, state: FormConnection): (() => void) => {
  const controller = new AbortController();
  const { signal } = controller;
  void state.submit().then((isSent) => {
    if (isSent || signal.aborted || !form.isConnected) return;
    controller.abort();
    flushSync();
    focusFirst(form, state.wrongPaths, state.errorSummary);
  });
  form.addEventListener("input", () => controller.abort(), { signal });
  return () => controller.abort();
};
