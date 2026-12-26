import {
  Arrangement, Column, DisposableEffect, Modifier, remember,
} from "compose-typescript";
import { Button, Text } from "compose-typescript/ui";
import { createUploadManager } from "compose-typescript/files";
import {
  UploadList, UploadSummary, type UploadLabels,
} from "compose-typescript/ui/files";

const labels: UploadLabels = {
  waiting: "Waiting",
  offline: "Waiting for a connection",
  paused: "Paused",
  done: "Uploaded",
  cancelled: "Cancelled",
  failed: () => "Failed",
  remaining: (seconds) => `${seconds} seconds left`,
  pause: (name) => `Pause ${name}`,
  resume: (name) => `Resume ${name}`,
  retry: (name) => `Try ${name} again`,
  cancel: (name) => `Cancel ${name}`,
  remove: (name) => `Remove ${name}`,
};

/**
 * Only pretends to send: 300 KB per second, to nowhere. A real app posts the file with
 * an HttpClient here.
 */
const pretendToSend = (
  file: File,
  {
    signal,
    onProgress,
  }: { signal: AbortSignal; onProgress: (sentBytes: number) => void },
) =>
  new Promise<string>((done, fail) => {
    let sent = 0;
    const timer = setInterval(() => {
      onProgress((sent = Math.min(file.size, sent + 30_000)));
      if (sent < file.size) return;
      clearInterval(timer);
      done(file.name);
    }, 100);
    signal.addEventListener("abort", () => {
      clearInterval(timer);
      fail(signal.reason);
    });
  });

const Uploads = () => {
  const manager = remember(() =>
    createUploadManager<string>({
      upload: pretendToSend,
      records: null,
      maxConcurrent: 2,
    }),
  );
  DisposableEffect(manager, () => () => manager.dispose());
  const add = () =>
    manager.addAll(
      [400_000, 900_000, 1_500_000].map(
        (size, i) => new File([new Uint8Array(size)], `photo-${i + 1}.bin`),
      ),
    );
  Column(
    {
      modifier: Modifier.fillMaxWidth(),
      verticalArrangement: Arrangement.spacedBy(12),
      horizontalAlignment: "stretch",
    },
    () => {
      Button({ variant: "outlined", onClick: add }, () =>
        Text("Upload three files"),
      );
      UploadSummary({
        manager,
        label: "All uploads",
        text: ({ done, files }) => `${done} of ${files} files`,
      });
      UploadList({
        uploads: manager.uploads,
        label: "Uploads",
        labels,
        onRemove: (upload) => manager.remove(upload),
      });
    },
  );
};
export default Uploads;
