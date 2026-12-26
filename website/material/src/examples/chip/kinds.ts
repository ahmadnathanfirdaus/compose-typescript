import {
  Avatar, Chip, Stack, SvgIcon, Typography,
} from "compose-typescript/material";

const CHECK = "m9.500 18.500-6-6 1.800-1.800 4.200 4.200L18.700 5.700l1.800 1.800z";

const Kinds = () => {
  Stack({ direction: "row", spacing: 1, wrap: true, alignItems: "center" }, () => {
    Chip({ label: "Waiting" });
    Chip({ label: "On the bench", color: "primary" });
    Chip({
      label: "Works again",
      color: "success",
      variant: "outlined",
      icon: () => SvgIcon(CHECK),
    });
    Chip({
      label: "Ines Moreau",
      variant: "outlined",
      // The name is on the chip already, so the avatar has none.
      avatar: () => Avatar({ contentDescription: "" }, () => Typography("IM")),
    });
    Chip({ label: "Small", size: "small" });
    Chip({ label: "Can be pressed", onClick: () => {} });
    Chip({ label: "All components", href: "/components", variant: "outlined" });
  });
};
export default Kinds;
