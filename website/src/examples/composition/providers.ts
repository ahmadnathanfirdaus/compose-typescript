import {
  Arrangement, Button, Colors, Column, CompositionLocalProvider, MaterialTheme,
  Modifier, Shapes, Text, compositionLocalOf,
} from "compose-typescript";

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
      MaterialTheme(
        {
          light: { primary: "#8a2f5b", onPrimary: "#ffffff", surface: "#fff5f9" },
          dark: { primary: "#ffb0cd", onPrimary: "#4a0f2c", surface: "#2a1620" },
          shapes: { small: "0" },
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
