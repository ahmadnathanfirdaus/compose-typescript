import type { Attachment } from "../../host/types.ts";
import { rememberUpdatedState } from "../../runtime/remember.ts";
import { Modifier, type ModifierChain } from "../../style/modifier.ts";
import { Element } from "../../foundation/element.ts";
import { isComposingKey } from "../text/composition-key.ts";

export interface RenameFieldProps {
  value: string;
  label: string;
  modifier?: ModifierChain;
  /** null when it was given up. `byKey` tells that the focus should go back to the row. */
  onDone: (name: string | null, byKey: boolean) => void;
}

/** Keeps what is typed itself, so nothing has to run again for every letter. Enter and leaving it accept the name, Escape does not. */
export const RenameField = (p: RenameFieldProps): void => {
  const latest = rememberUpdatedState(p);
  const start: Attachment = {
    name: "renameField", value: null,
    setup: (element) => {
      const input = element as HTMLInputElement;
      const controller = new AbortController();
      const { signal } = controller;
      let isDone = false;
      const done = (name: string | null, byKey: boolean) => {
        if (isDone) return;
        isDone = true;
        const clean = name?.trim();
        latest.value.onDone(clean && clean !== latest.value.value ? clean : null, byKey);
      };
      input.addEventListener("keydown", (e) => {
        // The letters belong to the name and not to the tree around it.
        e.stopPropagation();
        if (isComposingKey(e) || (e.key !== "Enter" && e.key !== "Escape")) return;
        e.preventDefault();
        done(e.key === "Enter" ? input.value : null, true);
      }, { signal });
      input.addEventListener("blur", () => done(input.value, false), { signal });
      input.focus();
      // People change the name and seldom what kind of file it is.
      const dot = input.value.lastIndexOf(".");
      input.setSelectionRange(0, dot > 0 ? dot : input.value.length);
      return () => {
        isDone = true;
        controller.abort();
      };
    },
  };
  Element("input", {
    modifier: Modifier.attach(start).then(p.modifier), value: p.value,
    attrs: { type: "text", "aria-label": p.label, autocomplete: "off", spellcheck: "false", draggable: "false" },
  });
};
