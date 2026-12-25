import { key } from "../../runtime/composer.ts";
import { Arrangement } from "../../style/arrangement.ts";
import { Modifier } from "../../style/modifier.ts";
import { Typography } from "../../style/theme.ts";
import { Element, type WithModifier } from "../../ui/element.ts";
import { LinearProgressIndicator } from "../../ui/feedback/progress.ts";
import { Column } from "../../ui/layout/flex.ts";
import { Text } from "../../ui/text/text.ts";
import type { UploadHandle } from "../types.ts";
import type { UploadManager } from "../upload-manager.ts";
import { rememberTransferRate, secondsLeft } from "./transfer-rate.ts";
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
  Column({ as: "ul", modifier: Modifier.fillMaxWidth().attr("role", "list").semantics(label).then(modifier), verticalArrangement: Arrangement.spacedBy(12) }, () => {
    for (const upload of uploads) {
      key(upload.id, () => Element("li", { modifier: Modifier.fillMaxWidth().css({ "list-style": "none" }) }, () => UploadItem({ ...item, upload })));
    }
  });
};

export interface UploadSummaryProps<R = unknown> extends WithModifier {
  manager: UploadManager<R>;
  /** Name of the progress bar for screen readers. */
  label: string;
  /** e.g. "3 of 8 files, 2 minutes left". */
  text: (totals: UploadTotals) => string;
}

/** All uploads of a manager in one line and one bar. */
export const UploadSummary = <R>(p: UploadSummaryProps<R>): void => {
  const { manager } = p;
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
  Column({ modifier: Modifier.fillMaxWidth().then(p.modifier), verticalArrangement: Arrangement.spacedBy(6) }, () => {
    Text(text, { style: Typography.label, modifier: Modifier.css({ "font-variant-numeric": "tabular-nums" }) });
    LinearProgressIndicator({ label: p.label, progress, valueText: text });
  });
};
