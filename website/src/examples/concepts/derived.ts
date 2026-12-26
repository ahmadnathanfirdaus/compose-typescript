import {
  Arrangement, Column, derivedStateOf, mutableStateOf, remember, type State,
} from "compose-typescript";
import { Slider, Text } from "compose-typescript/ui";

/**
 * Reads only `isTooFast`, so it runs again when that changes and not for every step of
 * the slider.
 */
const Warning = (isTooFast: State<boolean>) => {
  Text(isTooFast.value ? "Too fast for this road" : "Within the limit");
};

const SpeedCheck = () => {
  const speed = remember(() => mutableStateOf(40));
  const isTooFast = remember(() => derivedStateOf(() => speed.value > 50));
  Column({ verticalArrangement: Arrangement.spacedBy(12) }, () => {
    Slider({
      label: "Speed",
      value: speed.value,
      max: 100,
      valueText: `${speed.value} km/h`,
      onValueChange: (v) => (speed.value = v),
    });
    Warning(isTooFast);
  });
};
export default SpeedCheck;
