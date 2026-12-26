import type { ElementRef } from "../../host/types.ts";
import { flushSync } from "../../runtime/composer.ts";
import type { State } from "../../runtime/state.ts";
import { screenFrom } from "../../style/breakpoints.ts";
import { addBackEntry } from "../../basic/overlay/back-entry.ts";
import { isTopLayer, pushLayer } from "../../basic/overlay/layers.ts";
import { lockPageScroll } from "../../basic/overlay/page-scroll.ts";

/** Screens from this width on, named like the methods of Modifier. */
export type SearchWidth = "sm" | "md" | "lg";

interface Latest {
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
  inlineFrom?: SearchWidth;
  closeOnBack?: boolean;
}

/** Opens and closes the search. On narrow screens it lies above everything, and the page behind it stays in place. */
export class SearchController {
  readonly root: ElementRef = { current: null };
  readonly input: ElementRef<HTMLInputElement> = { current: null };
  constructor(private readonly latest: State<Latest>) {}

  private get isCovering(): boolean {
    return !matchMedia(screenFrom(this.latest.value.inlineFrom ?? "sm")).matches;
  }

  /** Phones only show the keyboard when the focus moves within the tap itself. */
  open(): void {
    this.latest.value.onExpandedChange(true);
    flushSync();
    this.input.current?.focus();
  }
  readonly close = (): void => {
    // Takes the keyboard of a phone away as well.
    if (this.isCovering) this.input.current?.blur();
    if (this.latest.value.expanded) this.latest.value.onExpandedChange(false);
  };

  /** Runs when it expands. The result undoes everything. */
  show(): () => void {
    const root = this.root.current!;
    const controller = new AbortController();
    const { signal } = controller;
    const stop: (() => void)[] = [() => controller.abort(), pushLayer(root)];
    if (this.isCovering) {
      root.showPopover?.();
      stop.push(() => root.hidePopover?.(), lockPageScroll());
      if (this.latest.value.closeOnBack) stop.push(addBackEntry(this.close));
    }
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || e.isComposing || !isTopLayer(root)) return;
      e.preventDefault();
      e.stopPropagation();
      this.close();
    }, { signal, capture: true });
    document.addEventListener("pointerdown", (e) => {
      if (!root.contains(e.target as Node)) this.close();
    }, { signal });
    return () => {
      for (const end of stop) end();
    };
  }
}
