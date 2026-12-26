import {
  Arrangement, Column, CompositionLocalProvider, Modifier, compositionLocalOf,
} from "compose-typescript";
import { Button, Colors, ComposeUiTheme, Shapes, Text } from "compose-typescript/ui";

const LocalUnit = compositionLocalOf(() => "km");

const Distance = (km: number) => {
  const unit = LocalUnit.current;
  Text(unit === "km" ? `${km} km` : `${Math.round(km * 0.621)} miles`);
};

const Providers = () => {
  Column(
    {
      modifier: Modifier.fillMaxWidth(),
      verticalArrangement: Arrangement.spacedBy(12),
      horizontalAlignment: "stretch",
    },
    () => {
      Distance(42);
      // Everything below the provider reads the other value, without an argument
      // on the
      // way.
      CompositionLocalProvider([LocalUnit.provides("miles")], () => Distance(42));
      ComposeUiTheme(
        {
          colors: {
            primary: { light: "#8a2f5b", dark: "#ffb0cd" },
            onPrimary: { light: "#ffffff", dark: "#4a0f2c" },
            surface: { light: "#fff5f9", dark: "#2a1620" },
          },
          corners: { small: 0 },
        },
        () => {
          Column(
            {
              modifier: Modifier.padding(16)
                .background(Colors.surface)
                .borderRadius(Shapes.small),
            },
            () => {
              Button({ onClick: () => {} }, () =>
                Text("Another theme for this part"),
              );
            },
          );
        },
      );
    },
  );
};
export default Providers;
