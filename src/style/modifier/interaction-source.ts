import type { Attachment } from "../../host/types.ts";
import { mutableStateOf, type State } from "../../runtime/state.ts";

export type InteractionKind = "hover" | "focus" | "press" | "drag";
export interface Interaction {
  kind: InteractionKind;
  active: boolean;
}

/**
 * What the user is doing with an element, as state:
 *
 *   const source = remember(() => new MutableInteractionSource());
 *   Box({ modifier: Modifier.clickable(save, { interactionSource: source }) });
 *   Text(source.collectIsPressedAsState().value ? "Pressed" : "Press me");
 *
 * For colors alone, hover(), focus(), and active() are cheaper: they are CSS and never recompose.
 */
export class MutableInteractionSource {
  private readonly states = {
    hover: mutableStateOf(false), focus: mutableStateOf(false), press: mutableStateOf(false), drag: mutableStateOf(false),
  };
  private readonly listeners = new Set<(i: Interaction) => void>();
  readonly attachment: Attachment = { name: "interactionSource+", key: this, value: null, setup: (el) => this.watch(el) };

  collectIsHoveredAsState(): State<boolean> { return this.states.hover; }
  /** Also true while something inside the element has focus. */
  collectIsFocusedAsState(): State<boolean> { return this.states.focus; }
  collectIsPressedAsState(): State<boolean> { return this.states.press; }
  collectIsDraggedAsState(): State<boolean> { return this.states.drag; }

  /** Called for every start and end. Returns the function that stops it. */
  subscribe(listener: (i: Interaction) => void): () => void {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  }

  emit(kind: InteractionKind, active: boolean): void {
    const state = this.states[kind];
    if (state.value === active) return;
    state.value = active;
    for (const listener of this.listeners) listener({ kind, active });
  }

  private watch(el: HTMLElement): () => void {
    const controller = new AbortController();
    const { signal } = controller;
    const isKey = (e: KeyboardEvent) => e.target === el && (e.key === "Enter" || e.key === " ");
    const release = () => this.emit("press", false);
    // A finger has no hover; browsers report one that stays after the tap.
    el.addEventListener("pointerenter", (e) => e.pointerType !== "touch" && this.emit("hover", true), { signal });
    el.addEventListener("pointerleave", () => this.emit("hover", false), { signal });
    el.addEventListener("pointerdown", (e) => e.button === 0 && this.emit("press", true), { signal });
    // The pointer may be released outside the element.
    window.addEventListener("pointerup", release, { signal });
    window.addEventListener("pointercancel", release, { signal });
    el.addEventListener("keydown", (e) => isKey(e) && this.emit("press", true), { signal });
    el.addEventListener("keyup", (e) => isKey(e) && release(), { signal });
    el.addEventListener("focusin", () => this.emit("focus", true), { signal });
    el.addEventListener("focusout", (e) => {
      if (el.contains(e.relatedTarget as Node | null)) return;
      this.emit("focus", false);
      release();
    }, { signal });
    if (el.contains(document.activeElement)) this.emit("focus", true);
    return () => {
      controller.abort();
      for (const kind of ["hover", "focus", "press"] as const) this.emit(kind, false);
    };
  }
}
