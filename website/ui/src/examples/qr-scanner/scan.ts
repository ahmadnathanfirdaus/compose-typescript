import { mutableStateOf, remember } from "compose-typescript";
import {
  readQrContent, rememberQrScanner, type QrContent,
} from "compose-typescript/qr";
import { AlertDialog, Button, Text } from "compose-typescript/ui";
import { QrScannerDialog } from "compose-typescript/ui/qr";

const Scan = () => {
  const isOpen = remember(() => mutableStateOf(false));
  const found = remember(() => mutableStateOf<QrContent | null>(null));
  const scanner = rememberQrScanner({
    onScan: ({ text }) => {
      isOpen.value = false;
      found.value = readQrContent(text);
    },
  });
  const content = found.value;
  const isSafe = content?.type === "url" && !content.warnings.length;

  Button({ onClick: () => (isOpen.value = true) }, () => Text("Scan a code"));
  QrScannerDialog({
    open: isOpen.value,
    onDismissRequest: () => (isOpen.value = false),
    scanner,
  });
  // The scanner opens nothing by itself: a code is written by a stranger.
  AlertDialog({
    open: content !== null,
    onDismissRequest: () => (found.value = null),
    title: content?.type === "url" ? `Open ${content.host}?` : "The code says",
    text:
      content?.type === "url" && !isSafe
        ? "This address is not safe to open."
        : (content?.text ?? ""),
    confirmLabel: isSafe ? "Open" : "OK",
    dismissLabel: isSafe ? "Cancel" : undefined,
    onConfirm: () => {
      if (content?.type === "url" && isSafe)
        window.open(content.url, "_blank", "noopener");
      found.value = null;
    },
  });
};
export default Scan;
