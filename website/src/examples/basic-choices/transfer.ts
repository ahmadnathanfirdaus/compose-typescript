import {
  BasicText, BasicTransferButton, BasicTransferList, BasicTransferOptions, Column,
  Modifier, Row, key, mutableStateOf, remember, type TransferSide,
} from "compose-typescript";
import { Colors } from "compose-typescript/ui";

const ISLANDS = ["Bali", "Flores", "Java", "Lombok", "Sumba"]
  .map((label) => ({ id: label, label }));

const list = Modifier.width(140).height(170).padding(4).border(1, Colors.outline)
  .borderRadius(8).css({ overflow: "auto" });
const option = Modifier.padding(6).borderRadius(4)
  .selected((m) => m.background(Colors.primaryContainer));
const button = Modifier.size(44).css({ "text-align": "center" })
  .border(1, Colors.outline).borderRadius(8).disabled((m) => m.alpha(0.4));

const Trip = () => {
  const trip = remember(() => mutableStateOf<string[]>(["Lombok"]));
  BasicTransferList({
    options: ISLANDS, value: trip.value, onValueChange: (ids) => (trip.value = ids),
    labels: { available: "All islands", chosen: "My trip" },
  }, (state) => {
    const Side = (side: TransferSide) => Column(() => {
      BasicText(`${state[side].label} (${state[side].count})`);
      BasicTransferOptions<{ label: string }>({
        side, modifier: list, optionModifier: option,
      }, (island) => BasicText(island.label));
    });
    Row({ modifier: Modifier.css({ gap: "12px", "align-items": "center" }) }, () => {
      Side("available");
      Column({ modifier: Modifier.css({ gap: "8px" }) }, () => {
        for (const [to, sign] of [["chosen", "›"], ["available", "‹"]] as const) {
          key(to, () => BasicTransferButton({ to, modifier: button }, () => {
            BasicText(sign);
          }));
        }
      });
      Side("chosen");
    });
  });
};

export default Trip;
