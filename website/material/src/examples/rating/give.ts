import { Modifier, mutableStateOf, remember } from "compose-typescript";
import { Rating, Stack, Typography } from "compose-typescript/material";

const WORDS = [
  "", "Still broken", "Works a little", "Works", "Like before", "Better than new",
];

const Give = () => {
  const stars = remember(() => mutableStateOf(4));
  const over = remember(() => mutableStateOf<number | null>(null));
  Stack({ direction: "row", spacing: 2, alignItems: "flex-end", wrap: true }, () => {
    Rating({
      label: "How does it work now?",
      value: stars.value,
      onValueChange: (next) => (stars.value = next),
      onHoverChange: (next) => (over.value = next),
      valueText: (n) => WORDS[n],
      size: "large",
    });
    Typography(WORDS[over.value ?? stars.value], {
      color: "textSecondary",
      modifier: Modifier.attr("aria-hidden", "true"),
    });
  });
};
export default Give;
