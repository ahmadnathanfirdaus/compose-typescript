import {
  Arrangement, Column, Modifier, NumberVisualTransformation,
  PatternVisualTransformation, allCaps, mutableStateOf, remember,
} from "compose-typescript";
import { Text, TextField } from "compose-typescript/ui";

const Formats = () => {
  const price = remember(() => mutableStateOf("1500000"));
  const card = remember(() => mutableStateOf(""));
  const code = remember(() => mutableStateOf(""));
  Column(
    {
      modifier: Modifier.fillMaxWidth().widthIn({ max: 420 }),
      verticalArrangement: Arrangement.spacedBy(18),
      horizontalAlignment: "stretch",
    },
    () => {
      TextField({
        label: "Price",
        prefix: "Rp",
        inputMode: "numeric",
        value: price.value,
        onValueChange: (text) => (price.value = text),
        visualTransformation: NumberVisualTransformation({ locale: "id" }),
      });
      TextField({
        label: "Card number",
        inputMode: "numeric",
        placeholder: "0000 0000 0000 0000",
        value: card.value,
        onValueChange: (text) => (card.value = text),
        visualTransformation: PatternVisualTransformation("#### #### #### ####"),
      });
      TextField({
        label: "Code, in capitals",
        value: code.value,
        onValueChange: (text) => (code.value = text),
        inputTransformation: allCaps("en"),
      });
      // What the state holds has no separators.
      Text(`price: "${price.value}", card: "${card.value}", code: "${code.value}"`);
    },
  );
};
export default Formats;
