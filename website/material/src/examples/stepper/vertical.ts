import { Modifier, mutableStateOf, remember } from "compose-typescript";
import {
  Button, Stack, StepButton, StepContent, Stepper, Typography,
} from "compose-typescript/material";

const STEPS = [
  { label: "Pull the plug", text: "And wait until the lamp is cold." },
  { label: "Look at the cable", text: "Is it broken near the plug or the switch?" },
  { label: "Change the bulb", text: "The old one says which kind it needs." },
];

const Vertical = () => {
  const active = remember(() => mutableStateOf(0));
  Stepper({
    contentDescription: "Repair a lamp", orientation: "vertical", steps: STEPS,
    activeStep: active.value, onStepClick: (index) => { active.value = index; },
  }, (step, { index }) => {
    StepButton();
    StepContent(() => {
      Typography(step.text);
      Stack({
        direction: "row", spacing: 1, modifier: Modifier.padding({ vertical: 16 }),
      }, () => {
        Button({
          variant: "contained", onClick: () => { active.value = index + 1; },
        }, () => Typography(index === STEPS.length - 1 ? "Finish" : "Continue"));
        if (index > 0) Button({
          onClick: () => { active.value = index - 1; },
        }, () => Typography("Back"));
      });
    });
  });
};
export default Vertical;
