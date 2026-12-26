import { Modifier, publicUrl } from "compose-typescript";
import { Avatar, Stack, SvgIcon, Typography } from "compose-typescript/material";

const BULB =
  "M12 2a7 7 0 0 0-4 12.700V17h8v-2.300A7 7 0 0 0 12 2zM9 19h6v1.500a1.500 1.500 0 0 1-1.500 1.500h-3A1.500 1.500 0 0 1 9 20.500z";

const Kinds = () => {
  Stack({ direction: "row", spacing: 2, wrap: true, alignItems: "center" }, () => {
    Avatar({
      contentDescription: "The radio",
      src: publicUrl("/samples/things/radio.svg"),
    });
    // The letters get a color that can be read on the background.
    Avatar(
      { contentDescription: "Ines Moreau", colors: { container: "#00695c" } },
      () => Typography("IM"),
    );
    Avatar(
      { contentDescription: "Tom Baker", colors: { container: "#6a1b9a" } },
      () => Typography("TB"),
    );
    Avatar(
      { contentDescription: "Lamps", variant: "rounded" },
      () => SvgIcon(BULB),
    );
    Avatar({ contentDescription: "Somebody new" });
    Avatar({
      contentDescription: "The clock",
      src: publicUrl("/samples/things/clock.svg"),
      variant: "square",
      modifier: Modifier.size(64),
    });
  });
};
export default Kinds;
