import { Alignment, Arrangement, BasicCheckbox, BasicText, Box, Icon, Modifier, Row, type BasicCheckboxProps } from "compose-typescript";
import { theme } from "../theme.ts";

const { colors, corners, motion, space } = theme;
const CHECK = "M5 12.5l4.5 4.5L19 7.5";

const Mark = (isChecked: boolean) => {
  Box({
    modifier: Modifier.size(28).borderRadius(corners.control).border(2, colors.ink)
      .background(isChecked ? colors.accent : "transparent").color(colors.onAccent)
      .transition(`background ${motion.quick}`).css({ "flex-shrink": "0" }),
    contentAlignment: Alignment.Center,
  }, () => {
    if (isChecked) Icon(CHECK, { size: 20 });
  });
};

/** A checkbox over the whole width. What is drawn takes the place of the box, and the real one stays for the keyboard and screen readers. */
export const CheckRow = ({ label, ...p }: BasicCheckboxProps & { label: string }) => {
  BasicCheckbox({
    ...p,
    modifier: Modifier.fillMaxWidth().padding({ vertical: space.m }).css({ "border-bottom": `1px solid ${colors.line}`, cursor: "pointer" }).then(p.modifier),
  }, ({ isChecked }) => {
    Row({ horizontalArrangement: Arrangement.spacedBy(space.m), verticalAlignment: Alignment.CenterVertically }, () => {
      Mark(isChecked);
      BasicText(label, { color: isChecked ? colors.quiet : colors.ink, modifier: Modifier.css({ "text-decoration": isChecked ? "line-through" : "none" }) });
    });
  });
};
