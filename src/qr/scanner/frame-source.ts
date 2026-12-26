import type { PictureSize } from "../types.ts";

/** HTMLMediaElement.HAVE_CURRENT_DATA, which test browsers lack. */
const HAVE_CURRENT_DATA = 2;
export interface Preview {
  video: HTMLVideoElement;
  /** Fills its place, so its sides may be cut off. */
  isCropped: boolean;
}
export interface Frame {
  video: HTMLVideoElement;
  size: PictureSize;
  /** null when all of the picture is seen, or none of it. */
  preview: PictureSize | null;
}

/** Gives the pictures of a camera, from a preview on the page, or without one from a <video> that nobody sees. */
export class FrameSource {
  private hidden: HTMLVideoElement | null = null;

  constructor(private readonly stream: MediaStream, private readonly previews: ReadonlySet<Preview>) {}

  /** null until there is a picture. */
  current(): Frame | null {
    const preview = [...this.previews].find(({ video }) => video.srcObject === this.stream);
    const video = preview?.video ?? (this.hidden ??= this.createHidden());
    // Phones pause it when another app was in front, or when a call came in.
    if (video.paused) void video.play()?.catch(() => {});
    const { videoWidth: width, videoHeight: height } = video;
    if (video.readyState < HAVE_CURRENT_DATA || !width || !height) return null;
    return { video, size: { width, height }, preview: preview?.isCropped ? { width: video.clientWidth, height: video.clientHeight } : null };
  }

  close(): void {
    if (!this.hidden) return;
    this.hidden.srcObject = null;
    this.hidden.remove();
    this.hidden = null;
  }

  private createHidden(): HTMLVideoElement {
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.setAttribute("aria-hidden", "true");
    video.srcObject = this.stream;
    // On the page and not hidden, because Safari on iPhone does not play it otherwise.
    for (const [name, value] of Object.entries({ position: "fixed", top: "0", left: "0", width: "1px", height: "1px", opacity: "0", "pointer-events": "none" })) video.style.setProperty(name, value);
    document.body.append(video);
    return video;
  }
}
