import { mutableStateOf, remember } from "compose-typescript";
import {
  BottomNavigation, BottomNavigationAction, SvgIcon,
} from "compose-typescript/material";

const LIST = "M4 5h16v2H4zM4 11h16v2H4zM4 17h16v2H4z";
const PEOPLE =
  "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 13.5c-4 0-8 1.8-8 4.7V20h16v-1.8c0-2.9-4-4.7-8-4.7z";
const PLACE = "M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zM12 6.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z";

const Pages = () => {
  const open = remember(() => mutableStateOf("things"));
  // In an app, give each action an `href`. The address says which one is open.
  BottomNavigation({
    contentDescription: "Main pages", value: open.value,
    onValueChange: (value) => { open.value = value; },
  }, () => {
    BottomNavigationAction({
      value: "things", label: "Things", icon: () => SvgIcon(LIST),
    });
    BottomNavigationAction({
      value: "helpers", label: "Helpers", icon: () => SvgIcon(PEOPLE),
    });
    BottomNavigationAction({
      value: "places", label: "Places", icon: () => SvgIcon(PLACE),
    });
  });
};
export default Pages;
