import { key, Arrangement, Modifier, Element, Column, type WithModifier } from "../../framework.ts";
import { rememberTransferRate, secondsLeft, type UploadHandle, type UploadManager } from "../../files/index.ts";
import { lookFor, type Look } from "../look/customize.ts";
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

/**
 *   UploadList({ uploads: vm.uploads.uploads, onRemove: (upload) => vm.uploads.remove(upload), label: stringResource("uploads"), labels });
 */
export const UploadList = <R>(p: UploadListProps<R>): void => {
  const { uploads, label, modifier, ...item } = p;
  if (!uploads.length) return;
  Column({ as: "ul", modifier: Modifier.fillMaxWidth().attr("role", "list").semantics(label).overrideWith(modifier), verticalArrangement: Arrangement.spacedBy(12) }, () => {
    for (const upload of uploads) {
      key(upload.id, () => Element("li", { modifier: Modifier.fillMaxWidth().css({ "list-style": "none" }) }, () => UploadItem({ ...item, upload })));
    }
  });
};

export interface UploadSummaryLook extends Pick<Look<"label" | "track" | "indicator", "label" | "progress">, "textStyle" | "colors" | "parts"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { uploadSummary: UploadSummaryLook }
}

export interface UploadSummaryProps<R = unknown> extends WithModifier, UploadSummaryLook {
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
  if (!uploads.length) return;
  const { progress, isOffline } = manager;
  const text = p.text({
    files: uploads.length, done: uploads.filter((upload) => upload.status === "done").length,
    failed: uploads.filter((upload) => upload.status === "failed").length,
    progress, sentBytes, totalBytes, bytesPerSecond: speed, secondsLeft: secondsLeft(totalBytes - sentBytes, speed), isOffline,
  });
  Column({ modifier: Modifier.fillMaxWidth().overrideWith(p.modifier), verticalArrangement: Arrangement.spacedBy(6) }, () => {
    Text(text, { style: { ...Typography.label, ...textStyle }, color: colors.label, modifier: Modifier.css({ "font-variant-numeric": "tabular-nums" }).overrideWith(parts.label) });
    LinearProgressIndicator({ label: p.label, progress, valueText: text, colors: { track: colors.track, indicator: colors.indicator }, modifier: parts.progress });
  });
};
