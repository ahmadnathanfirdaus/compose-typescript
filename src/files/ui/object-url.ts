import { DisposableEffect } from "../../runtime/effects.ts";
import { remember } from "../../runtime/remember.ts";
import { mutableStateOf } from "../../runtime/state.ts";

/** An address for a file on this device, for a preview. null at first; it is given back to the browser when it is no longer shown. */
export const rememberObjectUrl = (blob: Blob | null): string | null => {
  const url = remember(blob, () => mutableStateOf<string | null>(null));
  DisposableEffect(blob, () => {
    if (!blob) return;
    const created = URL.createObjectURL(blob);
    url.value = created;
    return () => URL.revokeObjectURL(created);
  });
  return url.value;
};
