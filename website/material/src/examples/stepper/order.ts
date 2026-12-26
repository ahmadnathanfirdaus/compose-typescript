import { Modifier, mutableStateOf, remember } from "compose-typescript";
import { Button, Stack, Stepper, Typography } from "compose-typescript/material";

const STEPS = [
  { label: "The thing" },
  { label: "A photo", optional: true, description: "If you have one" },
  { label: "When to come" },
];

const Order = () => {
  const active = remember(() => mutableStateOf(1));
  const isDone = active.value === STEPS.length;
  Stack({ spacing: 3 }, () => {
    Stepper({
      contentDescription: "Sign up for a repair", steps: STEPS,
      activeStep: active.value, onStepClick: (index) => { active.value = index; },
      alternativeLabel: true,
    });
    Typography(isDone ? "See you on Saturday." : STEPS[active.value].label, {
      align: "center",
    });
    Stack({ direction: "row", spacing: 1, justifyContent: "space-between" }, () => {
      Button({
        enabled: active.value > 0, onClick: () => { active.value -= 1; },
      }, () => Typography("Back"));
      Button({
        variant: "contained", modifier: Modifier.widthIn({ min: 100 }),
        onClick: () => { active.value = isDone ? 0 : active.value + 1; },
      }, () => Typography(isDone ? "Again" : "Next"));
    });
  });
};
export default Order;
