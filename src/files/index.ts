export type { PlainUpload, ResumableSession, ResumableTransport, UploadHandle, UploadStatus } from "./types.ts";
export {
  createUploadManager, type UploadManager, type UploadManagerConfig, type UploadMethod, type UploadOptions,
} from "./upload-manager.ts";
export { localUploadRecords, uploadRecordKey, type LocalUploadRecordsOptions, type UploadRecordStore } from "./upload-records.ts";
export { checkFile, matchesAccept, type FileLimits, type FileProblem } from "./file-checks.ts";
export { formatBytes } from "./format-bytes.ts";
export { checkFiles, type PickedFiles, type PickLimits, type PickProblem, type RejectedFile } from "./picked-files.ts";
export { rememberFilePicker, type FilePicker, type FilePickerOptions } from "./file-picker.ts";
export { onPasteFiles, type PasteFilesOptions } from "./paste-files.ts";
export { rememberObjectUrl } from "./object-url.ts";

/** For a drop zone and a list of uploads of your own. */
export { hasFiles, isSurelyRefused, readDrop } from "./dropped-files.ts";
export { rememberTransferRate, secondsLeft } from "./transfer-rate.ts";

/** Until 0.3.0, what people see is also here. It moved to the design system. */
export {
  /** @deprecated Import it from "compose-typescript/ui/files". */ FileDropZone,
  /** @deprecated Import it from "compose-typescript/ui/files". */ type DropState,
  /** @deprecated Import it from "compose-typescript/ui/files". */ type FileDropZoneProps,
  /** @deprecated Import it from "compose-typescript/ui/files". */ type FileDropZoneScope,
  /** @deprecated Import it from "compose-typescript/ui/files". */ FileThumbnail,
  /** @deprecated Import it from "compose-typescript/ui/files". */ type FileThumbnailProps,
  /** @deprecated Import it from "compose-typescript/ui/files". */ UploadItem,
  /** @deprecated Import it from "compose-typescript/ui/files". */ type UploadItemProps,
  /** @deprecated Import it from "compose-typescript/ui/files". */ UploadList,
  /** @deprecated Import it from "compose-typescript/ui/files". */ UploadSummary,
  /** @deprecated Import it from "compose-typescript/ui/files". */ type UploadListProps,
  /** @deprecated Import it from "compose-typescript/ui/files". */ type UploadSummaryProps,
  /** @deprecated Import it from "compose-typescript/ui/files". */ type UploadLabels,
  /** @deprecated Import it from "compose-typescript/ui/files". */ type UploadTotals,
} from "../ui/files/index.ts";
