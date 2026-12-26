import { Element, Modifier, mutableStateOf, remember } from "compose-typescript";
import {
  Button, MobileStepper, Paper, Typography,
} from "compose-typescript/material";

const TIPS = [
  "Bring the thing, and its cable.", "Tell us what happened before it broke.",
  "Stay with us. We repair it together.", "Take it home, or leave it for parts.",
];

const Phone = () => {
  const active = remember(() => mutableStateOf(0));
  Paper({
    variant: "outlined", modifier: Modifier.widthIn({ max: 380 }).fillMaxWidth(),
  }, () => {
    Element("div", { modifier: Modifier.padding(24).heightIn({ min: 112 }) }, () =>
      Typography(TIPS[active.value], { variant: "h6", as: "p" }),
    );
    MobileStepper({
      position: "static", steps: TIPS.length, activeStep: active.value,
      colors: { container: "transparent" },
      backButton: () => Button({
        size: "small", enabled: active.value > 0,
        onClick: () => { active.value -= 1; },
      }, () => Typography("Back")),
      nextButton: () => Button({
        size: "small", enabled: active.value < TIPS.length - 1,
        onClick: () => { active.value += 1; },
      }, () => Typography("Next")),
    });
  });
};
export default Phone;
