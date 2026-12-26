import { Grid, Modifier, key, mutableStateOf, remember } from "compose-typescript";
import { Button, Colors, MaterialTheme, Paper, Stack, Switch, TextField, Typography, type MaterialThemeProps } from "compose-typescript/material";

const THEMES: { title: string; theme: MaterialThemeProps }[] = [
  { title: "As it comes", theme: {} },
  { title: "Teal, square, compact", theme: { colors: { primary: "teal" }, corners: { borderRadius: 0 }, density: "compact" } },
  { title: "Dark, amber, no capitals", theme: { mode: "dark", colors: { primary: "#ffca28" }, groups: { textTransform: { button: "none" } } } },
  { title: "Red, round", theme: { colors: { primary: "#c62828" }, corners: { borderRadius: 12 }, components: { button: { shape: 100 } } } },
];

/** The same three components in four themes. */
export const Themes = () => {
  Grid({ columns: { base: 1, sm: 2, lg: 4 }, gap: 24 }, () => {
    for (const { title, theme } of THEMES) key(title, () => MaterialTheme(theme, () => Sample(title)));
  });
};

const Sample = (title: string) => {
  const isOn = remember(() => mutableStateOf(true));
  const name = remember(() => mutableStateOf("Desk lamp"));
  Paper({ variant: "outlined", contentPadding: 20, modifier: Modifier.color(Colors.textPrimary) }, () => {
    Stack({ spacing: 2 }, () => {
      Typography(title, { variant: "subtitle1", as: "h3", textStyle: { fontWeight: 500 } });
      TextField({ label: "What is broken", value: name.value, onValueChange: (text) => { name.value = text; }, fullWidth: true });
      Switch({ label: "I can help", checked: isOn.value, onCheckedChange: (on) => { isOn.value = on; } });
      Button({ variant: "contained", onClick: () => {}, modifier: Modifier.css({ "align-self": "flex-start" }) }, () => Typography("Sign up"));
    });
  });
};
