import { flushSync } from "../../runtime/composer.ts";
import { announce } from "../gesture/drag/live-region.ts";

const CONTROL = "input,select,textarea,button,[tabindex]";

const messageOf = (control: HTMLElement): string =>
  (control.getAttribute("aria-describedby") ?? "").split(" ").map((id) => (id && document.getElementById(id)?.textContent) || "").join(" ").trim();

/** false while there is no error yet. */
const focusFirst = (form: HTMLFormElement): boolean => {
  const invalid = [...form.querySelectorAll<HTMLElement>("[aria-invalid=true]")].find((x) => !x.matches(":disabled") && x.checkVisibility?.() !== false);
  if (!invalid) return false;
  const active = document.activeElement;
  // While the server was checking, the person may have gone on elsewhere.
  if (active && active !== document.body && !form.contains(active)) return true;
  const control = invalid.matches(CONTROL) ? invalid : invalid.querySelector<HTMLElement>(CONTROL);
  // Sent with Enter from this very field: nothing moves, so nothing would be read.
  if (control && control === active) announce(form, messageOf(control), "polite");
  else control?.focus();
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
