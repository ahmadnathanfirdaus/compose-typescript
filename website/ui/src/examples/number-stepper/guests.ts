import {
  Arrangement, Row, mutableStateOf, remember,
} from "compose-typescript";
import { NumberStepper } from "compose-typescript/ui";

const Booking = () => {
  const guests = remember(() => mutableStateOf(2));
  const weight = remember(() => mutableStateOf(1.5));
  Row({ wrap: true, horizontalArrangement: Arrangement.spacedBy(28) }, () => {
    NumberStepper({
      label: "Guests",
      value: guests.value,
      onValueChange: (value) => (guests.value = value),
      min: 1,
      max: 12,
      decreaseLabel: "Fewer guests",
      increaseLabel: "More guests",
    });
    NumberStepper({
      label: "Rice",
      value: weight.value,
      onValueChange: (value) => (weight.value = value),
      min: 0,
      step: 0.5,
      suffix: "kg",
    });
  });
};
export default Booking;
