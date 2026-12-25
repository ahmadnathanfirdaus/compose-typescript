import { mutableStateOf } from "../runtime/state.ts";
import type { PermissionName } from "../permissions/types.ts";
import { notePermissionAnswer } from "../permissions/permission-answers.ts";
import { DeviceState } from "./device-state.ts";
import type { OpenMedia } from "./shared-media.ts";

/** Something that delivers a live stream: camera, microphone, screen. Stops when the composable leaves. */
export abstract class CaptureState extends DeviceState {
  private readonly current = mutableStateOf<MediaStream | null>(null);
  private readonly starting = mutableStateOf(false);
  private media: OpenMedia | null = null;
  /** Counts attempts, so a late answer to an older one is closed right away. */
  private turn = 0;

  /** For a <video>, a recorder, or a call. null while off. */
  get stream(): MediaStream | null { return this.current.value; }
  get isActive(): boolean { return this.current.value !== null; }
  /** Waiting for the person's answer or for the device. */
  get isStarting(): boolean { return this.starting.value; }

  protected onStarted(_stream: MediaStream): void {}
  protected onStopped(): void {}
  /** The device stopped without stop() being called. */
  protected onEnded(): void {}

  protected override onEnter(): () => void {
    return () => this.stop();
  }

  readonly stop = (): void => {
    this.turn++;
    this.starting.value = false;
    this.release();
  };

  private release(): void {
    if (!this.media) return;
    const { media } = this;
    this.media = null;
    this.onStopped();
    media.close();
    this.current.value = null;
  }

  protected async open(asks: PermissionName[], request: () => Promise<OpenMedia>): Promise<boolean> {
    if (!this.begin() || !this.entered) return false;
    // Phones cannot open a second camera while the first is still running.
    this.stop();
    const { turn } = this;
    this.starting.value = true;
    try {
      const media = await request();
      for (const name of asks) notePermissionAnswer(name, "granted");
      if (turn !== this.turn) {
        media.close();
        return false;
      }
      this.adopt(media, turn);
      return true;
    } catch (e) {
      if (turn !== this.turn) return false;
      if (this.fail(e).kind === "denied") for (const name of asks) notePermissionAnswer(name, "denied");
      return false;
    } finally {
      if (turn === this.turn) this.starting.value = false;
    }
  }

  private adopt(media: OpenMedia, turn: number): void {
    this.media = media;
    this.current.value = media.stream;
    for (const track of media.stream.getTracks()) {
      // Only fires when the device stops by itself, not after track.stop().
      track.addEventListener("ended", () => {
        if (turn !== this.turn) return;
        this.stop();
        this.onEnded();
      });
    }
    this.onStarted(media.stream);
  }
}
