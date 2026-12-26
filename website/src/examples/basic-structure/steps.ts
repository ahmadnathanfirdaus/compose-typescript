import {
  BasicStepper, BasicText, Modifier, mutableStateOf, remember,
} from "compose-typescript";

const STEPS = [{ label: "Cart" }, { label: "Address" }, { label: "Payment" }];

const Order = () => {
  const step = remember(() => mutableStateOf(1));
  BasicStepper(
    {
      label: "Order",
      steps: STEPS,
      current: step.value,
      navigation: "free",
      onStepClick: (index) => (step.value = index),
      labels: { done: "done", error: "needs correcting", optional: "optional" },
      listModifier: Modifier.css({ display: "flex", gap: "24px" }),
    },
    ({ label }, { index, isCurrent }) =>
      BasicText(`${index + 1}. ${label}`, {
        style: { fontWeight: isCurrent ? 700 : 400 },
      }),
  );
};
export default Order;
