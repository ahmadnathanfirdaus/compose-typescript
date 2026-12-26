import { Grid, Modifier, key, mutableStateOf, remember } from "compose-typescript";
import {
  Alert, AppBar, Avatar, Button, Card, CardActions, CardContent, Checkbox, Chip, Fab, IconButton, LinearProgress, List, ListItem, ListItemAvatar, ListItemButton, ListItemText, Radio, RadioGroup, Rating, Slider, Stack,
  SvgIcon, Switch, Tab, Tabs, TextField, Toolbar, Typography,
} from "compose-typescript/material";

const MENU = "M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z";
const PLUS = "M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z";

/** Areas, lines, and text in both colors, on and off, right and wrong. Everything in it works. */
const Preview = () => {
  Stack({ spacing: 2 }, () => {
    Bar();
    Grid({ columns: { base: 1, sm: 2 }, gap: 16, modifier: Modifier.fillMaxWidth().css({ "align-items": "start" }) }, () => {
      SignUp();
      Stack({ spacing: 2 }, () => {
        People();
        Feedback();
      });
    });
  });
};
export default Preview;

const Bar = () => {
  const tab = remember(() => mutableStateOf("today"));
  AppBar({ as: "div", position: "static" }, () => {
    Toolbar(() => {
      IconButton({ edge: "start", color: "inherit", contentDescription: "Menu", onClick: () => {} }, () => SvgIcon(MENU));
      Typography("Repair day", { variant: "h6", as: "h2", modifier: Modifier.weight(1) });
      Button({ color: "inherit", onClick: () => {} }, () => Typography("Log in"));
    });
    Tabs({ contentDescription: "Days", value: tab.value, onValueChange: (value) => { tab.value = value; }, textColor: "inherit", colors: { indicator: "currentColor" } }, () => {
      for (const [value, label] of [["today", "Today"], ["next", "Next time"]]) key(value, () => Tab({ value, label }));
    });
  });
};

const SignUp = () => {
  const thing = remember(() => mutableStateOf("Desk lamp"));
  const age = remember(() => mutableStateOf("-3"));
  const size = remember(() => mutableStateOf("bag"));
  const hasTools = remember(() => mutableStateOf(true));
  const canWait = remember(() => mutableStateOf(true));
  const isSending = remember(() => mutableStateOf(false));
  Card({ as: "section" }, () => {
    CardContent(() => Stack({ spacing: 2 }, () => {
      Typography("Sign up", { variant: "h6", as: "h2" });
      TextField({ label: "What is broken", value: thing.value, onValueChange: (text) => { thing.value = text; }, fullWidth: true });
      TextField({ label: "Age in years", inputMode: "numeric", value: age.value, onValueChange: (text) => { age.value = text; }, fullWidth: true, error: Number(age.value) >= 0 ? null : "Nothing is younger than 0" });
      RadioGroup({ label: "How large", value: size.value, onValueChange: (value) => { size.value = value; }, row: true }, () => {
        Radio({ value: "bag", label: "Fits in a bag" });
        Radio({ value: "cart", label: "Needs a cart" });
      });
      Checkbox({ label: "I bring my own tools", checked: hasTools.value, onCheckedChange: (on) => { hasTools.value = on; } });
      Switch({ label: "I can wait for a spare part", color: "secondary", checked: canWait.value, onCheckedChange: (on) => { canWait.value = on; } });
    }));
    CardActions(() => {
      Button({ variant: "contained", loading: isSending.value, onClick: () => { isSending.value = true; setTimeout(() => { isSending.value = false; }, 1200); } }, () => Typography("Send"));
      Button({ variant: "outlined", onClick: () => {} }, () => Typography("Ask first"));
      Button({ onClick: () => {} }, () => Typography("Cancel"));
    });
  });
};

const People = () => {
  const chosen = remember(() => mutableStateOf("Ana"));
  Card({ as: "section" }, () => {
    Typography("Who helps", { variant: "h6", as: "h2", modifier: Modifier.padding({ horizontal: 16, top: 12 }) });
    List(() => {
      for (const [name, text] of [["Ana", "Lamps and cables"], ["Budi", "Bicycles"], ["Citra", "Sewing machines"]]) key(name, () => {
        ListItem({ disablePadding: true }, () => ListItemButton({ selected: chosen.value === name, onClick: () => { chosen.value = name; } }, () => {
          ListItemAvatar(() => Avatar({ contentDescription: "" }, () => Typography(name[0])));
          ListItemText(name, { secondary: text });
        }));
      });
    });
  });
};

const Feedback = () => {
  const kinds = remember(() => mutableStateOf("Lamps"));
  const stars = remember(() => mutableStateOf(4));
  const hours = remember(() => mutableStateOf(3));
  Card({ as: "section" }, () => {
    CardContent(() => Stack({ spacing: 2 }, () => {
      Stack({ direction: "row", spacing: 1, wrap: true }, () => {
        for (const label of ["Lamps", "Radios", "Toys"]) key(label, () => Chip({ label, color: kinds.value === label ? "primary" : "default", variant: kinds.value === label ? "filled" : "outlined", onClick: () => { kinds.value = label; } }));
      });
      Slider({ label: "Hours", value: hours.value, min: 1, max: 6, marks: true, valueLabelDisplay: "auto", onValueChange: (value) => { hours.value = value; } });
      LinearProgress({ contentDescription: "Fixed today", value: 70, color: "secondary" });
      Alert({ severity: "success" }, () => Typography("Seven of ten things work again."));
      Stack({ direction: "row", spacing: 2, justifyContent: "space-between", alignItems: "center" }, () => {
        Rating({ label: "The last time", value: stars.value, onValueChange: (value) => { stars.value = value ?? 0; } });
        Fab({ color: "secondary", size: "medium", contentDescription: "Add a thing", onClick: () => {} }, () => SvgIcon(PLUS));
      });
    }));
  });
};
