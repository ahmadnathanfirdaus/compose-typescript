import {
  Arrangement, Column, Modifier, Row, mutableStateOf, remember,
} from "compose-typescript";
import { Button, Stepper, Text } from "compose-typescript/ui";

const STEPS = [
  { label: "Cart" },
  { label: "Address" },
  { label: "Gift", optional: true },
  { label: "Payment" },
];

const Order = () => {
  const step = remember(() => mutableStateOf(1));
  const isDone = step.value === STEPS.length;
  Column(
    {
      modifier: Modifier.fillMaxWidth(),
      verticalArrangement: Arrangement.spacedBy(20),
      horizontalAlignment: "stretch",
    },
    () => {
      Stepper({
        label: "Order",
        steps: STEPS,
        current: step.value,
        onStepClick: (index) => (step.value = index),
      });
      Row({ horizontalArrangement: Arrangement.spacedBy(12) }, () => {
        Button({ enabled: !isDone, onClick: () => step.value++ }, () =>
          Text(isDone ? "Ordered" : "Next"),
        );
        Button({ variant: "text", onClick: () => (step.value = 0) }, () =>
          Text("Start over"),
        );
      });
    },
  );
};
export default Order;
