import { Icon, Modifier } from "compose-typescript";
import { Badge, BulletList, ListItem, Text } from "compose-typescript/ui";

const MAIL = ["M3 6h18v12H3z", "M3 7l9 7 9-7"];

const Lists = () => {
  BulletList(() => {
    ListItem(() => Text("A plain item with a mark in front of it"));
    ListItem(() => Text("Another one"));
  });
  // With slots, the same item becomes a row for menus, people, and settings.
  BulletList(
    { marker: "none", gap: 0, modifier: Modifier.margin({ top: 16 }) },
    () => {
      ListItem(
        {
          leading: () => Icon(MAIL),
          supporting: "Two unread",
          trailing: () => Badge({ count: 2, label: "2 unread" }),
          onClick: () => {},
        },
        () => Text("Inbox"),
      );
      ListItem(
        { leading: () => Icon(MAIL), supporting: "Nothing new", onClick: () => {} },
        () => Text("Archive"),
      );
    },
  );
};
export default Lists;
