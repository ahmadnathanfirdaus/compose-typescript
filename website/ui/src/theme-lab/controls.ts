import { Column, Element, Modifier, Row, key, mutableStateOf, remember, type MutableState } from "compose-typescript";
import { Button, Card, Colors, SegmentedButton, Shapes, SingleChoiceSegmentedButtonRow, Slider, Text, TextField, Typography, raised } from "compose-typescript/ui";
import { readColor } from "../../../shared/theme-lab/settings-tools.ts";
import { DEFAULTS, MAX_CORNERS, type ThemeSettings } from "./settings.ts";

const ACCENTS = { Orange: DEFAULTS.accent, Blue: "1f5fd0", Green: "1f8a4c", Pink: "d4145a", Yellow: "ffd400", Black: "1b1d20" };

export const Controls = (settings: MutableState<ThemeSettings>) => {
  const change = (changes: Partial<ThemeSettings>) => { settings.value = { ...settings.value, ...changes }; };
  const { accent, corners, density, mode } = settings.value;
  Card({ horizontalAlignment: "stretch", modifier: Modifier.fillMaxWidth().css({ gap: "24px" }) }, () => {
    Accent(accent, (value) => change({ accent: value }));
    Slider({ label: "Corners", value: corners, valueText: `${corners} px`, min: 0, max: MAX_CORNERS, onValueChange: (value) => change({ corners: value }) });
    Choice("Density", { comfortable: "Normal", compact: "Compact" }, density, (value) => change({ density: value }));
    Choice("Light or dark", { device: "As the page", light: "Light", dark: "Dark" }, mode, (value) => change({ mode: value }));
    Button({ variant: "text", enabled: JSON.stringify(settings.value) !== JSON.stringify(DEFAULTS), onClick: () => { settings.value = DEFAULTS; }, modifier: Modifier.css({ "align-self": "flex-start" }) }, () => Text("Start over"));
  });
};

const Choice = <V extends string>(label: string, options: Record<V, string>, value: V, onChange: (value: V) => void) => {
  Column({ modifier: Modifier.css({ gap: "8px" }) }, () => {
    Text(label, { style: Typography.label });
    SingleChoiceSegmentedButtonRow({ label }, () => {
      for (const name of Object.keys(options) as V[]) key(name, () => SegmentedButton({ selected: value === name, onClick: () => onChange(name) }, () => Text(options[name])));
    });
  });
};

const Accent = (accent: string, onChange: (accent: string) => void) => {
  /** What is typed right now, which may not be a color yet. */
  const typed = remember(() => mutableStateOf<string | null>(null));
  const text = typed.value ?? `#${accent}`;
  Column({ horizontalAlignment: "stretch", modifier: Modifier.css({ gap: "14px" }) }, () => {
    TextField({
      label: "Accent", value: text, maxLength: 7, autocomplete: "off",
      supportingText: "Six digits, such as #1f5fd0", error: readColor(text) ? null : "This is not a color",
      onValueChange: (value) => {
        typed.value = value;
        const color = readColor(value);
        if (color) onChange(color);
      },
      onBlur: () => { typed.value = null; },
      leadingIcon: () => Element("input", {
        attrs: { type: "color", value: `#${accent}`, "aria-label": "Choose the accent from a palette" },
        modifier: Modifier.size(28).padding(0).borderRadius(Shapes.extraSmall).css({ border: "0", background: "none", cursor: "pointer" }),
        on: { input: (e) => { typed.value = null; onChange((e.currentTarget as HTMLInputElement).value.slice(1)); } },
      }),
    });
    Row({ wrap: true, modifier: Modifier.semantics({ role: "group", label: "Ready accents" }).css({ gap: "10px" }) }, () => {
      for (const [name, color] of Object.entries(ACCENTS)) key(name, () => {
        const isChosen = color === accent;
        Element("button", {
          attrs: { type: "button", "aria-label": name, "aria-pressed": String(isChosen) },
          modifier: raised({ color: `#${color}` }).size(34).then(isChosen ? Modifier.css({ outline: `2px solid ${Colors.onSurface}`, "outline-offset": "5px" }) : undefined),
          on: { click: () => { typed.value = null; onChange(color); } },
        });
      });
    });
  });
};
