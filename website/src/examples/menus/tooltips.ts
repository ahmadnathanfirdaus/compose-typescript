import {
  Arrangement, Box, Icon, Modifier, Row, mutableStateOf, remember,
} from "compose-typescript";
import {
  Button, IconButton, Popup, RichTooltip, Text, Tooltip,
} from "compose-typescript/ui";

const PRINT = ["M7 8V4h10v4", "M7 17H4V8h16v9h-3", "M7 14h10v6H7z"];

const Hints = () => {
  const isOpen = remember(() => mutableStateOf(false));
  Row(
    {
      wrap: true,
      horizontalArrangement: Arrangement.spacedBy(16),
      verticalAlignment: "center",
    },
    () => {
      Tooltip({ text: "Print" }, () =>
        IconButton({ contentDescription: "Print", onClick: () => {} }, () =>
          Icon(PRINT),
        ),
      );
      RichTooltip(
        { title: "Drafts", text: "Kept on this device until you send them." },
        () =>
          Button({ variant: "text", onClick: () => {} }, () =>
            Text("Where are my drafts?"),
          ),
      );
      Box(() => {
        Button(
          {
            variant: "outlined",
            onClick: () => (isOpen.value = !isOpen.value),
            modifier: Modifier.attr("aria-expanded", String(isOpen.value)),
          },
          () => Text("Details"),
        );
        Popup(
          {
            label: "Details",
            expanded: isOpen.value,
            onDismissRequest: () => (isOpen.value = false),
            focus: "dialog",
          },
          () => {
            Text("A popup holds whatever you put in it.", {
              modifier: Modifier.padding(16),
            });
            Button({ variant: "text", onClick: () => (isOpen.value = false) }, () =>
              Text("Close"),
            );
          },
        );
      });
    },
  );
};
export default Hints;
