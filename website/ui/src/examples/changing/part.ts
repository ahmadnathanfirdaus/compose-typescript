import {
  Arrangement, Column, Modifier, Row, mutableStateOf, remember,
} from "compose-typescript";
import {
  Button, Colors, ComposeUiTheme, Shapes, Switch, Text, Typography,
} from "compose-typescript/ui";

const Part = () => {
  const isOn = remember(() => mutableStateOf(true));
  ComposeUiTheme(
    {
      mode: "dark",
      colors: { primary: "gold" },
      components: { button: { shape: 0 } },
    },
    () => {
      Column(
        {
          modifier: Modifier.fillMaxWidth()
            .padding(24)
            .background(Colors.surface)
            .borderRadius(Shapes.medium),
          verticalArrangement: Arrangement.spacedBy(16),
        },
        () => {
          Text("This part is dark on every page", { style: Typography.title });
          Switch({
            label: "Night boat",
            checked: isOn.value,
            onCheckedChange: (on) => (isOn.value = on),
          });
          Row({ horizontalArrangement: Arrangement.spacedBy(12) }, () => {
            Button({ onClick: () => {} }, () => Text("Book"));
            Button({ variant: "outlined", onClick: () => {} }, () => Text("Later"));
          });
        },
      );
    },
  );
};
export default Part;
