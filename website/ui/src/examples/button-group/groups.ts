import {
  Arrangement, Column, mutableStateOf, remember,
} from "compose-typescript";
import {
  Button, ButtonGroup, DropdownMenuItem, SplitButton, Text,
} from "compose-typescript/ui";

const Groups = () => {
  const isOpen = remember(() => mutableStateOf(false));
  const last = remember(() => mutableStateOf("Nothing sent yet"));
  const send = (how: string) => {
    last.value = how;
    isOpen.value = false;
  };
  Column({ verticalArrangement: Arrangement.spacedBy(16) }, () => {
    ButtonGroup({ label: "Page", connected: true }, () => {
      Button({ variant: "tonal", onClick: () => {} }, () => Text("Back"));
      Button({ variant: "tonal", onClick: () => {} }, () => Text("Forward"));
    });
    SplitButton(
      {
        onClick: () => send("Sent now"),
        menuLabel: "More ways to send",
        menuExpanded: isOpen.value,
        onMenuExpandedChange: (open) => (isOpen.value = open),
        menu: () => {
          DropdownMenuItem({ onClick: () => send("Goes out tomorrow") }, () =>
            Text("Send tomorrow"),
          );
          DropdownMenuItem({ onClick: () => send("Kept as a draft") }, () =>
            Text("Keep as a draft"),
          );
        },
      },
      () => Text("Send"),
    );
    Text(last.value);
  });
};
export default Groups;
