import { Arrangement, BasicText, Column, Modifier, mutableStateOf, remember, type Content } from "compose-typescript";
import { Rating, RatingThemeScope } from "../../src/index.ts";

export const meta = { title: "{{name}}" };

const Example = (title: string, content: Content) => {
  Column({ as: "section", verticalArrangement: Arrangement.spacedBy(8) }, () => {
    BasicText(title, { as: "h2", style: { fontWeight: 600 } });
    content();
  });
};

/** Every way to use the package, to look at while working on it. */
const DemoPage = () => {
  const stars = remember(() => mutableStateOf(3));
  const change = (value: number) => (stars.value = value);

  Column({ as: "main", modifier: Modifier.padding(32).css({ "font-family": "system-ui, sans-serif" }), verticalArrangement: Arrangement.spacedBy(32) }, () => {
    BasicText("{{name}}", { as: "h1", style: { fontSize: "2rem", fontWeight: 700 } });
    Example("As it comes", () => Rating({ label: "Rating", value: stars.value, onValueChange: change }));
    Example("Ten, drawn by the app", () => {
      Rating({ label: "Rating out of ten", value: stars.value, onValueChange: change, max: 10 }, ({ isOn }) => BasicText(isOn ? "●" : "○", { style: { fontSize: "1.5rem" } }));
    });
    Example("In other colors", () => {
      RatingThemeScope({ colors: { star: "crimson" } }, () => Rating({ label: "Rating in red", value: stars.value, onValueChange: change }));
    });
    Example("Switched off", () => Rating({ label: "Rating that cannot be changed", value: stars.value, onValueChange: change, enabled: false }));
  });
};
export default DemoPage;
