import { rememberLocale, remember, Alignment, Arrangement, Modifier, Column, Row, Announcement, ExpandableContent, Icon, type ModifierChain, type WithModifier } from "../../framework.ts";
import { formatBytes, rememberTransferRate, secondsLeft, type UploadHandle } from "../../files/index.ts";
import { fittingColors } from "../table/fitting-colors.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { motionOf, type Animated } from "../overlay/theme-speed.ts";
import { Colors, Typography } from "../theme/theme.ts";
import { IconButton } from "../button/button.ts";
import { LinearProgressIndicator } from "../feedback/progress.ts";
import { Text } from "../text/text.ts";
import { FileThumbnail } from "./file-thumbnail.ts";
import type { UploadLabels } from "./upload-labels.ts";

/** `label` is the text below the name, and `track` and `indicator` are for the progress. */
export type UploadItemColors = "container" | "content" | "label" | "error" | "track" | "indicator";
/** It lies flat, and has no plate of its own: give it `colors.container` and `contentPadding`, or put the list on a Card. */
export interface UploadItemLook extends Look<UploadItemColors, "title" | "text" | "progress" | "button"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { uploadItem: UploadItemLook }
}

/** `animationSpec` is for what comes and goes: the progress, and the whole item in an UploadList. */
export interface UploadItemProps<R = unknown> extends WithModifier, UploadItemLook, Animated {
  upload: UploadHandle<R>;
  labels: UploadLabels;
  /** Takes the upload out of the list, with a button once it is finished or failed. */
  onRemove?: (upload: UploadHandle<R>) => void;
  /** Instead of the picture or icon. */
  thumbnail?: (upload: UploadHandle<R>) => void;
  /** false hides the pause button, e.g. for uploads in one request, which would start over. */
  canPause?: boolean;
  isOffline?: boolean;
}

const ICONS = {
  pause: ["M9 6v12", "M15 6v12"], resume: "M8 5l11 7-11 7z", retry: ["M20 11a8 8 0 1 0-2.3 6.7", "M20 5v6h-6"], close: "M6 6l12 12M18 6L6 18",
};

interface Action {
  icon: string | string[];
  label: string;
  onClick: () => void;
}

/** One upload: picture, name, how far it is, and its buttons. */
export const UploadItem = <R>(props: UploadItemProps<R>): void => {
  const p: UploadItemProps<R> = { ...props, ...lookFor("uploadItem", props) };
  const { parts = {} } = p;
  const colors = fittingColors(p.colors);
  const { upload, labels, canPause = true } = p;
  const { file, status } = upload;
  const isOpen = status === "uploading" || status === "waiting" || status === "paused";
  const text = rememberStatusText(p);
  const statusAtStart = remember(() => status);
  const hasNews = status !== statusAtStart && (status === "done" || status === "failed");

  const main: Action | null =
    status === "paused" ? { icon: ICONS.resume, label: labels.resume(file.name), onClick: () => upload.resume() }
    : status === "failed" || status === "cancelled" ? { icon: ICONS.retry, label: labels.retry(file.name), onClick: () => upload.retry() }
    : isOpen && canPause && upload.progress < 1 ? { icon: ICONS.pause, label: labels.pause(file.name), onClick: () => upload.pause() }
    : null;
  const { onRemove } = p;
  const other: Action | null = isOpen ? { icon: ICONS.close, label: labels.cancel(file.name), onClick: () => upload.cancel() }
    : onRemove ? { icon: ICONS.close, label: labels.remove(file.name), onClick: () => onRemove(upload) } : null;

  let look = Modifier.fillMaxWidth();
  if (colors.container) look = look.background(colors.container);
  if (colors.content) look = look.color(colors.content);
  look = look.overrideWith(lookModifier(p));
  Row({ modifier: look.overrideWith(p.modifier), verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12) }, () => {
    if (p.thumbnail) p.thumbnail(upload);
    else FileThumbnail({ file });
    Column({ modifier: Modifier.weight(1), verticalArrangement: Arrangement.spacedBy(4) }, () => {
      Text(file.name, { style: Typography.label, maxLines: 1, modifier: parts.title });
      Text(text, {
        style: Typography.bodySmall, color: status === "failed" ? colors.error ?? Colors.error : colors.label ?? Colors.muted,
        modifier: Modifier.css({ "font-variant-numeric": "tabular-nums" }).overrideWith(parts.text),
      });
      // Everything is sent, and now the server is busy with it for an unknown time.
      ExpandableContent(isOpen, () => LinearProgressIndicator({ label: file.name, colors: { track: colors.track, indicator: colors.indicator }, modifier: parts.progress, progress: status === "uploading" && upload.progress >= 1 ? undefined : upload.progress }), { animationSpec: motionOf(p, "fast") });
    });
    // One button that changes, so it keeps the focus when pause turns into resume.
    if (main) ActionButton(main, parts.button);
    if (other) ActionButton(other, parts.button);
    Announcement(hasNews ? `${file.name}: ${text}` : "");
  });
};

const ActionButton = ({ icon, label, onClick }: Action, modifier?: ModifierChain): void => {
  IconButton({ contentDescription: label, onClick, modifier }, () => Icon(icon));
};

const rememberStatusText = <R>({ upload, labels, isOffline }: UploadItemProps<R>): string => {
  const locale = rememberLocale();
  const { file, status, sentBytes } = upload;
  const speed = rememberTransferRate(sentBytes, status === "uploading" && sentBytes < file.size);
  switch (status) {
    case "waiting": return isOffline ? labels.offline ?? labels.waiting : labels.waiting;
    case "done": return labels.done;
    case "cancelled": return labels.cancelled;
    case "failed": return labels.failed(upload.error, file);
  }
  const left = secondsLeft(file.size - sentBytes, speed);
  return [
    status === "paused" && labels.paused,
    `${formatBytes(sentBytes, locale)} / ${formatBytes(file.size, locale)}`,
    speed !== null && `${formatBytes(speed, locale)}/s`,
    left !== null && labels.remaining?.(left),
  ].filter(Boolean).join(" · ");
};
