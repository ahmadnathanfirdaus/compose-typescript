import { key } from "compose-typescript";
import {
  SvgIcon, Timeline, TimelineConnector, TimelineContent, TimelineDot, TimelineItem,
  TimelineSeparator, Typography, type TimelineDotDefaults,
} from "compose-typescript/material";

const CROSS =
  "m6.500 5 5.500 5.500L17.500 5 19 6.500 13.500 12l5.500 5.500-1.500 1.500-5.500-5.500L6.500 19 5 17.500l5.500-5.500L5 6.500z";
const LOUPE =
  "M10 3a7 7 0 0 1 5.600 11.200l5.100 5.100-1.400 1.400-5.100-5.100A7 7 0 1 1 10 3zm0 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10z";
const CHECK = "m9.500 18.500-6-6 1.800-1.800 4.200 4.200L18.700 5.700l1.800 1.800z";
interface Step {
  icon: string;
  color: TimelineDotDefaults["color"];
  title: string;
  text: string;
}
const STEPS: Step[] = [
  { icon: CROSS, color: "error", title: "Broken", text: "The radio is silent" },
  { icon: LOUPE, color: "primary", title: "Found", text: "A cold solder joint" },
  { icon: CHECK, color: "success", title: "Works", text: "Both sides, and loud" },
];

const BothSides = () => {
  Timeline({ position: "alternate", contentDescription: "One radio" }, () => {
    STEPS.forEach(({ icon, color, title, text }, i) => key(title, () => {
      TimelineItem(() => {
        TimelineSeparator(() => {
          TimelineDot({ color }, () => SvgIcon(icon, { fontSize: "small" }));
          if (i < STEPS.length - 1) TimelineConnector();
        });
        TimelineContent(() => {
          Typography(title, { variant: "h6", as: "h3" });
          Typography(text, { color: "textSecondary" });
        });
      });
    }));
  });
};
export default BothSides;
