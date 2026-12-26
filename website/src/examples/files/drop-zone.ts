import {
  Column, Modifier, key, mutableStateOf, remember,
} from "compose-typescript";
import { ListItem, BulletList, Text } from "compose-typescript/ui";
import {
  formatBytes, type PickedFiles, type PickProblem,
} from "compose-typescript/files";
import { FileDropZone, FileThumbnail } from "compose-typescript/ui/files";

const REASONS: Record<PickProblem, string> = {
  type: "is not a picture",
  size: "is larger than 5 MB",
  count: "is one too many",
  folder: "is a folder",
};

const Attachments = () => {
  const picked = remember(() =>
    mutableStateOf<PickedFiles>({ files: [], rejected: [] }),
  );
  // Nothing leaves this page: the files are only read by your browser.
  Column(
    { modifier: Modifier.fillMaxWidth(), horizontalAlignment: "stretch" },
    () => {
      FileDropZone({
        label: "Drop pictures here, or choose them",
        hint: "Up to 3 pictures of 5 MB",
        refusedLabel: "Only pictures",
        accept: "image/*",
        multiple: true,
        maxFiles: 3,
        maxBytes: 5 * 1024 * 1024,
        onPick: (result) => (picked.value = result),
      });
      BulletList({ marker: "none", modifier: Modifier.margin({ top: 12 }) }, () => {
        for (const file of picked.value.files)
          key(file.name, () => {
            ListItem(
              {
                leading: () => FileThumbnail({ file }),
                supporting: formatBytes(file.size, "en"),
              },
              () => Text(file.name),
            );
          });
        for (const { file, reason } of picked.value.rejected)
          key(file.name, () =>
            ListItem(() => Text(`${file.name} ${REASONS[reason]}`)),
          );
      });
    },
  );
};
export default Attachments;
