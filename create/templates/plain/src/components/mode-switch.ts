import { BasicRadio, BasicRadioGroup, BasicText, Modifier, Row, key, rememberColorMode, setColorMode, type ColorMode } from "compose-typescript";
import { theme } from "../theme.ts";

const { colors, corners, text } = theme;
const MODES: [ColorMode, string][] = [["system", "Auto"], ["light", "Light"], ["dark", "Dark"]];

/** Light, dark, or whatever the device is set to. The choice is kept, and applies before the page shows for the first time. */
export const ModeSwitch = () => {
  BasicRadioGroup({ label: "Colors", value: rememberColorMode(), onValueChange: (mode) => setColorMode(mode as ColorMode) }, () => {
    Row(() => {
      for (const [mode, label] of MODES) key(mode, () => {
        BasicRadio({ value: mode, modifier: Modifier.borderRadius(corners.control).css({ cursor: "pointer" }) }, ({ isSelected }) => {
          BasicText(label, {
            style: text.label, color: isSelected ? colors.paper : colors.quiet,
            modifier: Modifier.padding({ horizontal: 10, vertical: 8 }).borderRadius(corners.control).background(isSelected ? colors.ink : "transparent").css({ display: "block" }),
          });
        });
      });
    });
  });
};
