import { Modifier, mutableStateOf, remember } from "compose-typescript";
import { MultiSelect } from "compose-typescript/ui";

const SKILLS = [
  "Baking", "Drawing", "Driving", "First aid", "Gardening", "Repairs", "Sewing",
].map((label) => ({ id: label, label }));

const Skills = () => {
  const skills = remember(() => mutableStateOf(["Driving", "First aid"]));
  MultiSelect({
    label: "What can you help with?",
    placeholder: "Choose up to four",
    value: skills.value,
    onValueChange: (ids) => (skills.value = ids),
    options: SKILLS,
    maxChosen: 4,
    modifier: Modifier.fillMaxWidth().widthIn({ max: 420 }),
  });
};
export default Skills;
