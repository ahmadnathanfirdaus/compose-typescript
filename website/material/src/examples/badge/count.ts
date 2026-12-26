import { mutableStateOf, remember } from "compose-typescript";
import {
  Badge, Button, IconButton, Stack, SvgIcon, Typography,
} from "compose-typescript/material";

const MAIL =
  "M4 5h16a2 2 0 0 1 2 2l-10 6L2 7a2 2 0 0 1 2-2zM2 9.300l10 6 10-6V17a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z";

const Count = () => {
  const unread = remember(() => mutableStateOf(3));
  const count = unread.value;
  Stack({ direction: "row", spacing: 3, wrap: true, alignItems: "center" }, () => {
    // The button has the name, so nothing is read twice.
    IconButton(
      { contentDescription: `Questions, ${count} new`, onClick: () => {} },
      () => Badge({ badgeContent: count, color: "error" }, () => SvgIcon(MAIL)),
    );
    Button({ onClick: () => (unread.value += 1) }, () => Typography("Ask one"));
    Button({ onClick: () => (unread.value += 97) }, () => Typography("Ask 97"));
    Button({ onClick: () => (unread.value = 0) }, () => Typography("Read all"));
  });
};
export default Count;
