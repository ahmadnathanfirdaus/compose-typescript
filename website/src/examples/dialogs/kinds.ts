import {
  Arrangement, Column, Row, key, mutableStateOf, remember,
} from "compose-typescript";
import {
  Button, Dialog, Drawer, FullScreenDialog, ModalBottomSheet, Text, Typography,
} from "compose-typescript/ui";

const KINDS = ["Dialog", "Full screen", "Drawer", "Bottom sheet"] as const;

const Overlays = () => {
  const open = remember(() => mutableStateOf<(typeof KINDS)[number] | null>(null));
  const close = () => (open.value = null);
  const content = () =>
    Column({ verticalArrangement: Arrangement.spacedBy(12) }, () => {
      Text("Same content, another frame", { as: "h2", style: Typography.title });
      Text(
        "Escape closes it, and the focus goes back to the button that opened it.",
      );
      Button({ onClick: close }, () => Text("Close"));
    });

  Row({ wrap: true, horizontalArrangement: Arrangement.spacedBy(10) }, () => {
    for (const kind of KINDS)
      key(kind, () =>
        Button({ variant: "outlined", onClick: () => (open.value = kind) }, () =>
          Text(kind),
        ),
      );
  });
  Dialog(
    { label: "Dialog", open: open.value === "Dialog", onDismissRequest: close },
    content,
  );
  FullScreenDialog(
    {
      label: "Full screen",
      open: open.value === "Full screen",
      onDismissRequest: close,
    },
    content,
  );
  Drawer(
    { label: "Drawer", open: open.value === "Drawer", onDismissRequest: close },
    content,
  );
  ModalBottomSheet(
    {
      label: "Bottom sheet",
      dragHandleLabel: "Resize",
      open: open.value === "Bottom sheet",
      onDismissRequest: close,
    },
    content,
  );
};
export default Overlays;
