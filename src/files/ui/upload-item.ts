import { rememberLocale } from "../../i18n/locale.ts";
import { remember } from "../../runtime/remember.ts";
import { Alignment, Arrangement } from "../../style/arrangement.ts";
import { Modifier } from "../../style/modifier.ts";
import { Colors, Typography } from "../../style/theme.ts";
import { IconButton } from "../../ui/button/button.ts";
import type { WithModifier } from "../../ui/element.ts";
import { LinearProgressIndicator } from "../../ui/feedback/progress.ts";
import { Column, Row } from "../../ui/layout/flex.ts";
import { Announcement } from "../../ui/loading/announcement.ts";
import { Icon } from "../../ui/media/media.ts";
import { Text } from "../../ui/text/text.ts";
import { formatBytes } from "../format-bytes.ts";
import type { UploadHandle } from "../types.ts";
import { FileThumbnail } from "./file-thumbnail.ts";
import { rememberTransferRate, secondsLeft } from "./transfer-rate.ts";
import type { UploadLabels } from "./upload-labels.ts";

export interface UploadItemProps<R = unknown> extends WithModifier {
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
export const UploadItem = <R>(p: UploadItemProps<R>): void => {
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

  Row({ modifier: Modifier.fillMaxWidth().then(p.modifier), verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12) }, () => {
    if (p.thumbnail) p.thumbnail(upload);
    else FileThumbnail({ file });
    Column({ modifier: Modifier.weight(1), verticalArrangement: Arrangement.spacedBy(4) }, () => {
      Text(file.name, { style: Typography.label, maxLines: 1 });
      Text(text, {
        style: Typography.bodySmall, color: status === "failed" ? Colors.error : Colors.muted,
        modifier: Modifier.css({ "font-variant-numeric": "tabular-nums" }),
      });
      // Everything is sent, and now the server is busy with it for an unknown time.
      if (isOpen) LinearProgressIndicator({ label: file.name, progress: status === "uploading" && upload.progress >= 1 ? undefined : upload.progress });
    });
    // One button that changes, so it keeps the focus when pause turns into resume.
    if (main) ActionButton(main);
    if (other) ActionButton(other);
    Announcement(hasNews ? `${file.name}: ${text}` : "");
  });
};

const ActionButton = ({ icon, label, onClick }: Action): void => {
  IconButton({ contentDescription: label, onClick, modifier: Modifier.css({ "flex-shrink": "0" }) }, () => Icon(icon));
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
