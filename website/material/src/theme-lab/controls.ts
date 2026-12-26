import { Element, Modifier, key, mutableStateOf, remember, type MutableState } from "compose-typescript";
import { Button, FormLabel, Paper, Slider, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from "compose-typescript/material";
import { readColor } from "../../../shared/theme-lab/settings-tools.ts";
import { DEFAULTS, MAX_CORNERS, type ThemeSettings } from "./settings.ts";

export const Controls = (settings: MutableState<ThemeSettings>) => {
  const change = (changes: Partial<ThemeSettings>) => { settings.value = { ...settings.value, ...changes }; };
  const { primary, secondary, corners, density, buttons, mode } = settings.value;
  Paper({ as: "section", elevation: 2, contentPadding: 20, modifier: Modifier.semantics("Theme") }, () => {
    Stack({ spacing: 3 }, () => {
      Color("Primary", primary, (value) => change({ primary: value }));
      Color("Secondary", secondary, (value) => change({ secondary: value }));
      Slider({ label: "Corners", value: corners, valueText: (value) => `${value} px`, valueLabelDisplay: "auto", min: 0, max: MAX_CORNERS, onValueChange: (value) => change({ corners: value }) });
      Choice("Density", { comfortable: "Normal", compact: "Compact" }, density, (value) => change({ density: value }));
      Choice("Words on buttons", { capitals: "CAPITALS", written: "As written" }, buttons, (value) => change({ buttons: value }));
      Choice("Light or dark", { device: "As the page", light: "Light", dark: "Dark" }, mode, (value) => change({ mode: value }));
      Button({ enabled: JSON.stringify(settings.value) !== JSON.stringify(DEFAULTS), onClick: () => { settings.value = DEFAULTS; }, modifier: Modifier.css({ "align-self": "flex-start" }) }, () => Typography("Start over"));
    });
  });
};

const Choice = <V extends string>(label: string, options: Record<V, string>, value: V, onChange: (value: V) => void) => {
  Stack({ spacing: 1 }, () => {
    FormLabel(label, { as: "span", modifier: Modifier.attr("aria-hidden", "true") });
    ToggleButtonGroup({ contentDescription: label, exclusive: true, required: true, size: "small", color: "primary", value, onValueChange: (next) => onChange(next as V) }, () => {
      for (const name of Object.keys(options) as V[]) key(name, () => ToggleButton({ value: name, modifier: Modifier.css({ "text-transform": "none" }) }, () => Typography(options[name])));
    });
  });
};

const Color = (label: string, color: string, onChange: (color: string) => void) => {
  /** What is typed right now, which may not be a color yet. */
  const typed = remember(() => mutableStateOf<string | null>(null));
  const text = typed.value ?? `#${color}`;
  TextField({
    label, value: text, size: "small", fullWidth: true, maxLength: 7, autocomplete: "off", error: readColor(text) ? null : "Six digits, such as #1976d2",
    onValueChange: (value) => {
      typed.value = value;
      const read = readColor(value);
      if (read) onChange(read);
    },
    onBlur: () => { typed.value = null; },
    startAdornment: () => Element("input", {
      attrs: { type: "color", value: `#${color}`, "aria-label": `Choose ${label.toLowerCase()} from a palette` },
      modifier: Modifier.size(28).padding(0).borderRadius(4).css({ border: "0", background: "none", cursor: "pointer", "flex-shrink": "0" }),
      on: { input: (e) => { typed.value = null; onChange((e.currentTarget as HTMLInputElement).value.slice(1)); } },
    }),
  });
};
