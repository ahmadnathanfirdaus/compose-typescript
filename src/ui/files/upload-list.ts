import { AnimatedItems, Arrangement, Modifier, Column, remember, rememberExpansion, type WithModifier } from "../../framework.ts";
import { rememberTransferRate, secondsLeft, type UploadHandle, type UploadManager } from "../../files/index.ts";
import { lookFor, type Look } from "../look/customize.ts";
import { motionOf, type Animated } from "../overlay/theme-speed.ts";
import { Typography } from "../theme/theme.ts";
import { LinearProgressIndicator } from "../feedback/progress.ts";
import { Text } from "../text/text.ts";
import { UploadItem, type UploadItemProps } from "./upload-item.ts";
import type { UploadTotals } from "./upload-labels.ts";

export interface UploadListProps<R = unknown> extends Omit<UploadItemProps<R>, "upload"> {
  /** Usually manager.uploads. */
  uploads: readonly UploadHandle<R>[];
  /** Name of the list for screen readers. */
  label: string;
}

const ITEM = Modifier.fillMaxWidth().css({ "list-style": "none" });

/**
 *   UploadList({ uploads: vm.uploads.uploads, onRemove: (upload) => vm.uploads.remove(upload), label: stringResource("uploads"), labels });
 */
export const UploadList = <R>(p: UploadListProps<R>): void => {
  const { uploads, label, modifier, ...item } = p;
  const animationSpec = motionOf(p, "medium");
  const list = rememberExpansion(uploads.length > 0, { animationSpec });
  if (!list.isPresent) return;
  Column({ as: "ul", modifier: Modifier.fillMaxWidth().attr("role", "list").semantics(label).then(list.modifier).overrideWith(modifier), verticalArrangement: Arrangement.spacedBy(12) }, () => {
    AnimatedItems(uploads, { key: (upload) => upload.id, as: "li", modifier: ITEM, animationSpec }, (upload) => UploadItem({ ...item, upload }));
  });
};

export interface UploadSummaryLook extends Pick<Look<"label" | "track" | "indicator", "label" | "progress">, "textStyle" | "colors" | "parts"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { uploadSummary: UploadSummaryLook }
}

export interface UploadSummaryProps<R = unknown> extends WithModifier, UploadSummaryLook, Animated {
  manager: UploadManager<R>;
  /** Name of the progress bar for screen readers. */
  label: string;
  /** e.g. "3 of 8 files, 2 minutes left". */
  text: (totals: UploadTotals) => string;
}

/** All uploads of a manager in one line and one bar. */
export const UploadSummary = <R>(p: UploadSummaryProps<R>): void => {
  const { manager } = p;
  const { colors = {}, parts = {}, textStyle } = lookFor("uploadSummary", p);
  const uploads = manager.uploads.filter((upload) => upload.status !== "cancelled");
  const sum = (sizeOf: (upload: UploadHandle<R>) => number) => uploads.reduce((total, upload) => total + sizeOf(upload), 0);
  const totalBytes = sum((upload) => upload.file.size);
  const sentBytes = sum((upload) => (upload.status === "done" ? upload.file.size : upload.sentBytes));
  const speed = rememberTransferRate(sentBytes, uploads.some((upload) => upload.status === "uploading"));
  const motion = rememberExpansion(uploads.length > 0, { animationSpec: motionOf(p, "medium") });
  // What it says while it leaves.
  const last = remember(() => ({ text: "", progress: 0 }));
  if (!motion.isPresent) return;
  const { progress, isOffline } = manager;
  if (uploads.length) last.progress = progress;
  if (uploads.length) last.text = p.text({
    files: uploads.length, done: uploads.filter((upload) => upload.status === "done").length,
    failed: uploads.filter((upload) => upload.status === "failed").length,
    progress, sentBytes, totalBytes, bytesPerSecond: speed, secondsLeft: secondsLeft(totalBytes - sentBytes, speed), isOffline,
  });
  const { text } = last;
  Column({ modifier: Modifier.fillMaxWidth().then(motion.modifier).overrideWith(p.modifier), verticalArrangement: Arrangement.spacedBy(6) }, () => {
    Text(text, { style: { ...Typography.label, ...textStyle }, color: colors.label, modifier: Modifier.css({ "font-variant-numeric": "tabular-nums" }).overrideWith(parts.label) });
    LinearProgressIndicator({ label: p.label, progress: last.progress, valueText: text, colors: { track: colors.track, indicator: colors.indicator }, modifier: parts.progress });
  });
};
