import {
  Column, Icon, Modifier, Row, key, mutableStateOf, remember,
} from "compose-typescript";
import {
  Badge, Button, Colors, DismissibleNavigationDrawer, ModalNavigationDrawer,
  NavigationDrawerItem, Text,
} from "compose-typescript/ui";

const INBOX = ["M4 13V5h16v8", "M4 13h5l1 3h4l1-3h5v6H4z"];
const FOLDERS = ["Inbox", "Sent", "Trash"];

const Drawers = () => {
  const folder = remember(() => mutableStateOf("Inbox"));
  const isOpen = remember(() => mutableStateOf(true));
  const isModalOpen = remember(() => mutableStateOf(false));
  const items = () => {
    for (const label of FOLDERS)
      key(label, () =>
        NavigationDrawerItem({
          label,
          icon: () => Icon(INBOX),
          selected: folder.value === label,
          badge: label === "Inbox" ? () => Badge({ count: 4 }) : undefined,
          onClick: () => {
            folder.value = label;
            isModalOpen.value = false;
          },
        }),
      );
  };
  Row(
    {
      modifier: Modifier.fillMaxWidth()
        .height(230)
        .clip()
        .border(1, Colors.outline),
    },
    () => {
      DismissibleNavigationDrawer(
        {
          label: "Folders",
          open: isOpen.value,
          width: 190,
          modifier: Modifier.height("100%").css({ "min-height": "0" }),
        },
        items,
      );
      Column({ modifier: Modifier.weight(1).padding(12) }, () => {
        Text(folder.value);
        Button(
          {
            variant: "text",
            onClick: () => (isOpen.value = !isOpen.value),
            modifier: Modifier.attr("aria-expanded", String(isOpen.value)),
          },
          () => Text(isOpen.value ? "Hide the menu" : "Show the menu"),
        );
        Button({ variant: "text", onClick: () => (isModalOpen.value = true) }, () =>
          Text("Open it on top"),
        );
      });
    },
  );
  ModalNavigationDrawer(
    {
      label: "Folders",
      open: isModalOpen.value,
      onDismissRequest: () => (isModalOpen.value = false),
    },
    items,
  );
};
export default Drawers;
