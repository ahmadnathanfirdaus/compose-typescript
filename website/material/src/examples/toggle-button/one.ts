import { mutableStateOf, remember } from "compose-typescript";
import {
  SvgIcon, ToggleButton, ToggleButtonGroup,
} from "compose-typescript/material";

const LIST = "M4 5h16v3H4zM4 10.500h16v3H4zM4 16h16v3H4z";
const TILES = "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z";

const One = () => {
  const view = remember(() => mutableStateOf("list"));
  ToggleButtonGroup(
    {
      contentDescription: "How the repairs are shown",
      exclusive: true,
      required: true,
      value: view.value,
      onValueChange: (next) => (view.value = next),
    },
    () => {
      ToggleButton({ value: "list", contentDescription: "List" }, () =>
        SvgIcon(LIST),
      );
      ToggleButton({ value: "tiles", contentDescription: "Tiles" }, () =>
        SvgIcon(TILES),
      );
    },
  );
};
export default One;
