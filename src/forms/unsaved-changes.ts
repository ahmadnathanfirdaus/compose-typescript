import { DisposableEffect } from "../runtime/effects.ts";
import { remember } from "../runtime/remember.ts";
import { rememberNavigationBlocker, type NavigationBlocker } from "../router/navigation-blocker.ts";
import type { FormState } from "./form-state.ts";

/**
 * Holds people on the page while a form has changes that were not sent. Ask them while `pending` is not null:
 *
 *   const blocker = rememberUnsavedChangesBlocker(form);
 *   AlertDialog({
 *     open: blocker.pending !== null, title: "Leave without saving?",
 *     confirmLabel: "Leave", dismissLabel: "Stay", onConfirm: blocker.proceed, onDismissRequest: blocker.stay,
 *   });
 *
 * onSubmit can navigate: that waits until the form counts as saved, and then goes on without a question.
 */
export const rememberUnsavedChangesBlocker = (form: FormState<any, any>): NavigationBlocker => {
  const { isChanged, isSubmitting } = form;
  // Once it is saved there is nothing to hold back, but what waited has to go on first.
  const waiting = remember(() => ({ isWaiting: false }));
  const blocker = rememberNavigationBlocker(isChanged || waiting.isWaiting);
  const { pending } = blocker;
  waiting.isWaiting = pending !== null;
  DisposableEffect(pending, isChanged, () => {
    if (pending !== null && !isChanged) blocker.proceed();
  });
  // Whether there is something to ask is only known once it was sent.
  return { pending: isSubmitting || !isChanged ? null : pending, proceed: blocker.proceed, stay: blocker.stay };
};
