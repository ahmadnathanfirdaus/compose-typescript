import {
  Arrangement, Column, Modifier, mutableStateOf, remember,
} from "compose-typescript";
import { RangeSlider, Slider, VerticalSlider } from "compose-typescript/ui";

const Sliders = () => {
  const volume = remember(() => mutableStateOf(40));
  const price = remember(() => mutableStateOf({ start: 200, end: 800 }));
  Column(
    {
      modifier: Modifier.fillMaxWidth().widthIn({ max: 420 }),
      verticalArrangement: Arrangement.spacedBy(24),
      horizontalAlignment: "stretch",
    },
    () => {
      Slider({
        label: "Volume",
        value: volume.value,
        valueText: `${volume.value}%`,
        onValueChange: (v) => (volume.value = v),
      });
      RangeSlider({
        label: "Price per night",
        startLabel: "Lowest price",
        endLabel: "Highest price",
        max: 1000,
        step: 50,
        minDistance: 100,
        value: price.value,
        valueText: (v) => `Rp ${v}.000`,
        onValueChange: (range) => (price.value = range),
      });
      VerticalSlider({
        label: "The same volume, upwards",
        height: 140,
        value: volume.value,
        valueText: `${volume.value}%`,
        onValueChange: (v) => (volume.value = v),
      });
    },
  );
};
export default Sliders;
