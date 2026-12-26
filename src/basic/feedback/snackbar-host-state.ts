import { mutableStateOf, type State } from "../../runtime/state.ts";

export interface SnackbarMessage {
  text: string;
  action?: { label: string; onClick: () => void };
  /** Adds a button that takes the message away, e.g. "Close". Give it to messages with an action, which stay. */
  dismissLabel?: string;
}

const SHORT = 5000;

/** Keep it in a ViewModel or remember, then show it with the SnackbarHost of a design system, or with BasicSnackbarHost(state). */
export class SnackbarHostState {
  private readonly message = mutableStateOf<SnackbarMessage | null>(null);
  private readonly shown = mutableStateOf(false);
  private duration = SHORT;
  private timer: ReturnType<typeof setTimeout> | undefined;

  get current(): State<SnackbarMessage | null> { return this.message; }
  get visible(): State<boolean> { return this.shown; }

  /**
   * As in Compose, a message with an action stays until it is used, dismissed, or replaced: nobody can tell how long
   * someone needs to reach a button. Others go after 5 seconds.
   */
  show(message: string | SnackbarMessage, durationMillis?: number): void {
    // Always a new object, so the same words said twice count as two messages.
    this.message.value = typeof message === "string" ? { text: message } : { ...message };
    this.duration = durationMillis ?? (this.message.value.action ? Infinity : SHORT);
    this.shown.value = true;
    this.resume();
  }
  dismiss(): void {
    this.pause();
    this.shown.value = false;
  }

  /** Internal: it does not go away while someone is reading or using it. */
  pause(): void {
    clearTimeout(this.timer);
  }
  /** Internal. Starts from the beginning. */
  resume(): void {
    this.pause();
    if (this.shown.value && Number.isFinite(this.duration)) this.timer = setTimeout(() => this.dismiss(), this.duration);
  }
}
