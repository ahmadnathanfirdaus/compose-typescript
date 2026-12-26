import {
  Arrangement, Column, CompositionLocalProvider, Modifier, ProvideTextStyle,
  compositionLocalOf,
} from "compose-typescript";
import { Text } from "compose-typescript/ui";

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
    },
    () => {
      Distance(42);
      // Everything below a provider reads the other value, and nothing in between has
      // to pass it on.
      CompositionLocalProvider([LocalUnit.provides("miles")], () => Distance(42));
      ProvideTextStyle({ fontSize: "1.5rem", fontWeight: 700 }, () => Distance(42));
    },
  );
};
export default Providers;
