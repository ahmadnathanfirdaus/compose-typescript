import {
  BasicRadio, BasicRadioGroup, BasicSwitch, BasicText, Box, Column, Modifier,
  key, mutableStateOf, remember,
} from "compose-typescript";

/** Keeps its colors in the contrast themes of Windows. */
const drawn = Modifier.css({ "forced-color-adjust": "none" });

const DayAndNight = () => {
  const dark = remember(() => mutableStateOf(false));
  BasicSwitch({
    checked: dark.value, onCheckedChange: (v) => (dark.value = v),
    contentDescription: "Night", modifier: Modifier.borderRadius(18),
  }, ({ isChecked }) => {
    const track = drawn.width(64).height(36).padding(4).borderRadius(18)
      .background(isChecked ? "#223a5e" : "#8fd0f5").transition();
    const thumb = Modifier.size(28).borderRadius(14).transition()
      .background(isChecked ? "#dfe6f2" : "#ffd84d")
      .css({ "margin-inline-start": isChecked ? "28px" : "0" });
    Box({ modifier: track }, () => Box({ modifier: thumb }, () => {}));
  });
};

const Stars = () => {
  const stars = remember(() => mutableStateOf("3"));
  BasicRadioGroup({
    label: "Rating", name: "rating", value: stars.value,
    onValueChange: (v) => (stars.value = v),
  }, () => {
    for (const n of [1, 2, 3, 4, 5]) key(n, () => {
      const color = n <= Number(stars.value) ? "#c77700" : "#8a8f98";
      BasicRadio({
        value: String(n), contentDescription: `${n} of 5 stars`,
      }, () => BasicText("★", { style: { fontSize: "2rem" }, color }));
    });
  });
};

const Drawn = () => {
  Column({ modifier: Modifier.css({ gap: "16px" }) }, () => {
    DayAndNight();
    Stars();
  });
};

export default Drawn;
