import { DisposableEffect } from "../runtime/effects.ts";
import { remember } from "../runtime/remember.ts";
import { mutableStateOf } from "../runtime/state.ts";
import { deviceError, findObstacle, toDeviceError, type DeviceError } from "../permissions/device-error.ts";

/**
 * Base of every state object here. Until the composable is on the page `isSupported` is false and the other fields hold
 * a neutral value, so the first composition is the same as in the exported HTML.
 */
export abstract class DeviceState {
  /** Used in messages, e.g. "camera". */
  protected abstract readonly subject: string;
  protected readonly needsHttps: boolean = true;
  private readonly support = mutableStateOf<{ obstacle: DeviceError | null } | null>(null);
  protected readonly failure = mutableStateOf<DeviceError | null>(null);
  protected entered = false;

  /** Only called in the browser, after mounting. */
  protected abstract hasApi(): boolean;
  /** Starts what has to run while the composable is there; the result ends it. */
  protected onEnter(): (() => void) | void {}

  get isSupported(): boolean { return this.support.value !== null && !this.support.value.obstacle; }
  /** Why it is not supported: the browser lacks it, or the page is not on HTTPS. */
  get unsupportedReason(): DeviceError | null { return this.support.value?.obstacle ?? null; }
  /** What went wrong last. The next attempt clears it. */
  get error(): DeviceError | null { return this.failure.value; }

  /** @internal */
  readonly enter = (): (() => void) => {
    this.entered = true;
    const obstacle = this.findObstacle();
    this.support.value = { obstacle };
    const leave = obstacle ? undefined : this.onEnter();
    return () => {
      this.entered = false;
      leave?.();
    };
  };

  private findObstacle(): DeviceError | null {
    return findObstacle(this.subject, () => this.hasApi(), this.needsHttps);
  }

  /** Call first in every action: clears the last error, and reports it when the browser cannot do this at all. */
  protected begin(): boolean {
    this.failure.value = this.findObstacle();
    return this.failure.value === null;
  }

  protected fail(cause: unknown): DeviceError {
    return (this.failure.value = toDeviceError(cause, this.subject));
  }

  protected failUnsupported(what: string): void {
    this.failure.value = deviceError("unsupported", what);
  }

  /** null when it failed; the reason is then in `error`. */
  protected async attempt<T>(action: () => Promise<T>): Promise<T | null> {
    if (!this.begin()) return null;
    try {
      return await action();
    } catch (e) {
      this.fail(e);
      return null;
    }
  }
}

/** Keeps a state object for as long as the composable is there. */
export const rememberDeviceState = <S extends DeviceState>(create: () => S): S => {
  const state = remember(create);
  DisposableEffect(state, state.enter);
  return state;
};
