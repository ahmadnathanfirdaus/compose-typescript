import { mutableStateOf, remember } from "compose-typescript";
import {
  Tab, TabContext, TabPanel, Tabs, Typography,
} from "compose-typescript/material";

const Panels = () => {
  const open = remember(() => mutableStateOf("problem"));
  TabContext({
    value: open.value, onValueChange: (value) => { open.value = value; },
  }, () => {
    Tabs({ contentDescription: "Desk lamp" }, () => {
      Tab({ value: "problem", label: "Problem" });
      Tab({ value: "parts", label: "Parts" });
      Tab({ value: "photos", label: "Photos", enabled: false });
    });
    TabPanel({ value: "problem" }, () =>
      Typography("It flickers when somebody touches the cable."),
    );
    TabPanel({ value: "parts" }, () => Typography("A plug, and 20 cm of cable."));
    TabPanel({ value: "photos" }, () => Typography("There are none."));
  });
};
export default Panels;
