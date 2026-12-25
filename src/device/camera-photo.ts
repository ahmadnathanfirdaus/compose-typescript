export interface PhotoOptions {
  type?: "image/jpeg" | "image/webp" | "image/png";
  /** 0..1, for JPEG and WebP. Default: 0.92 */
  quality?: number;
  /** Keep the mirrored look of the preview. Default: false, so text stays readable. */
  mirrored?: boolean;
  /** Without extension. Default: "photo-" and the time. */
  name?: string;
}
const FRAME_TIMEOUT_MILLIS = 5000;

/** HTMLMediaElement.HAVE_CURRENT_DATA, which test browsers lack. */
const HAVE_CURRENT_DATA = 2;
const hasFrame = (video: HTMLVideoElement) => video.readyState >= HAVE_CURRENT_DATA && video.videoWidth > 0;

const nextFrame = (video: HTMLVideoElement): Promise<void> => new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new DOMException("No frame", "TimeoutError")), FRAME_TIMEOUT_MILLIS);
  video.addEventListener("loadeddata", () => {
    clearTimeout(timer);
    resolve();
  }, { once: true });
});

/** A photo without a preview on the page needs a <video> of its own for a moment. */
const openVideo = async (stream: MediaStream): Promise<HTMLVideoElement> => {
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.srcObject = stream;
  await video.play();
  if (!hasFrame(video)) await nextFrame(video);
  return video;
};

const draw = (video: HTMLVideoElement, mirrored: boolean): HTMLCanvasElement => {
  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const context = canvas.getContext("2d")!;
  if (mirrored) {
    context.translate(canvas.width, 0);
    context.scale(-1, 1);
  }
  context.drawImage(video, 0, 0);
  return canvas;
};

/** Takes what the camera sees now, at the resolution of the stream. Uses a running preview when there is one. */
export const photographStream = async (
  stream: MediaStream, previews: Iterable<HTMLVideoElement>,
  { type = "image/jpeg", quality = 0.92, mirrored = false, name = `photo-${Date.now()}` }: PhotoOptions,
): Promise<File> => {
  const preview = [...previews].find((video) => video.srcObject === stream && hasFrame(video));
  const video = preview ?? await openVideo(stream);
  try {
    const canvas = draw(video, mirrored);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
    if (!blob) throw new Error("Could not make a photo from the camera picture.");
    // Safari cannot write WebP and gives PNG instead, so the extension follows the result.
    const extension = blob.type.split("/")[1]?.replace("jpeg", "jpg") ?? "jpg";
    return new File([blob], `${name}.${extension}`, { type: blob.type });
  } finally {
    if (!preview) video.srcObject = null;
  }
};
