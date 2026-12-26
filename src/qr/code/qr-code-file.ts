import { saveBlob } from "../../network/download.ts";
import { layOut, type QrLook } from "./qr-layout.ts";

export interface QrFileOptions extends QrLook {
  text: string;
  /** SVG stays sharp in every size, so it is best for print. PNG is what chats and documents take. Default: "png" */
  type?: "svg" | "png";
  /** Width of the PNG in px. Default: 1024 */
  size?: number;
}

/** A file knows nothing of the page, so variables such as var(--brand) are replaced by what they stand for. */
const resolved = (color: string): string => {
  if (!/var\(|light-dark\(|currentcolor/i.test(color)) return color;
  const probe = document.createElement("span");
  probe.style.color = color;
  probe.hidden = true;
  document.body.append(probe);
  const found = getComputedStyle(probe).color;
  probe.remove();
  return found || color;
};

const asDataUrl = async (src: string): Promise<string> => {
  if (src.startsWith("data:")) return src;
  const response = await fetch(src);
  if (!response.ok) throw new Error(`The picture for the QR code did not load: HTTP ${response.status}`);
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
};
const escaped = (text: string): string => text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

const draw = async (p: QrFileOptions) => {
  const layout = layOut(p.text, p);
  const { dark, light } = layout.colors;
  return { ...layout, dark: resolved(dark), light: resolved(light), picture: p.picture && layout.hole ? await asDataUrl(p.picture.src) : null };
};
type Drawing = Awaited<ReturnType<typeof draw>>;

/** Without a loss in any size. `size` is only the one that programs start with. */
const toSvg = ({ side, path, place, dark, light, picture }: Drawing, size: number): string => {
  const image = picture && `<image href="${escaped(picture)}" x="${place.x}" y="${place.y}" width="${place.width}" height="${place.height}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${side} ${side}"><rect width="${side}" height="${side}" fill="${escaped(light)}"/><path d="${path}" fill="${escaped(dark)}"/>${image ?? ""}</svg>`;
};

const loadImage = async (src: string): Promise<HTMLImageElement> => {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
};

const toPng = async ({ side, path, place, dark, light, picture }: Drawing, wanted: number): Promise<Blob> => {
  // Every square gets the same number of whole pixels. Without that some would be wider than others.
  const scale = Math.max(1, Math.round(wanted / side));
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = side * scale;
  const context = canvas.getContext("2d")!;
  context.scale(scale, scale);
  context.fillStyle = light;
  context.fillRect(0, 0, side, side);
  context.fillStyle = dark;
  context.fill(new Path2D(path));
  if (picture) {
    const image = await loadImage(picture);
    const fit = Math.min(place.width / image.naturalWidth, place.height / image.naturalHeight);
    const [width, height] = [image.naturalWidth * fit, image.naturalHeight * fit];
    context.drawImage(image, (side - width) / 2, (side - height) / 2, width, height);
  }
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("The browser could not save the QR code as a picture.");
  return blob;
};

/** The code as a file, with everything QrCode can draw. Only in the browser. A picture from another site needs its permission (CORS). */
export const createQrCodeFile = async (options: QrFileOptions): Promise<Blob> => {
  const { type = "png", size = 1024 } = options;
  const drawing = await draw(options);
  return type === "svg" ? new Blob([toSvg(drawing, size)], { type: "image/svg+xml" }) : toPng(drawing, size);
};

export interface QrDownloadOptions extends QrFileOptions {
  /** Without extension. Default: "qr-code" */
  fileName?: string;
}
/** Hands the code to the person as a file. Call it from a click. */
export const downloadQrCode = async ({ fileName = "qr-code", ...options }: QrDownloadOptions): Promise<void> =>
  saveBlob(await createQrCodeFile(options), `${fileName}.${options.type ?? "png"}`);
