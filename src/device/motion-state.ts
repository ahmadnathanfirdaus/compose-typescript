import { DisposableEffect } from "../runtime/effects.ts";
import { remember } from "../runtime/remember.ts";
import { mutableStateOf } from "../runtime/state.ts";
import { rememberPermissionState } from "../permissions/remember-permission.ts";
import type { PermissionState } from "../permissions/types.ts";
import { DeviceState } from "./device-state.ts";
import type { Join } from "./shared-source.ts";

/** Shared by motion and orientation: starts by itself once allowed, and passes on one reading per frame. */
export abstract class MotionState<T> extends DeviceState {
  private readonly latest = mutableStateOf<T | null>(null);
  protected abstract readonly source: Join<T>;

  /** On iPhone and iPad, call `permission.request()` from a click. Elsewhere it is granted from the start. */
  constructor(readonly permission: PermissionState) {
    super();
  }

  /** null until the first reading. Stays null on devices without the sensor, which browsers do not tell apart. */
  get reading(): T | null { return this.latest.value; }

  /** @internal */
  readonly listen = (): (() => void) | void => {
    if (!this.isSupported) return;
    return this.source((reading) => (this.latest.value = reading));
  };
}

export const rememberMotionState = <S extends MotionState<unknown>>(enabled: boolean, create: (permission: PermissionState) => S): S => {
  const permission = rememberPermissionState("motion");
  const state = remember(permission, () => create(permission));
  DisposableEffect(state, state.enter);
  const isListening = enabled && permission.isGranted;
  DisposableEffect(state, isListening, () => (isListening ? state.listen() : undefined));
  return state;
};
