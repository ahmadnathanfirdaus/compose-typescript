import {
  Button, Stack, SvgIcon, Typography, createSvgIcon,
} from "compose-typescript/material";

// In an app, a file such as src/icons.ts has these.
const LampIcon = createSvgIcon("M8 3h8l4 10H4zM11 13h2v5h4v2H7v-2h4z");

const Sizes = () => {
  Stack({ spacing: 2, alignItems: "flex-start" }, () => {
    Stack({ direction: "row", spacing: 2, alignItems: "center" }, () => {
      LampIcon({ fontSize: "small" });
      LampIcon();
      LampIcon({ fontSize: "large", color: "primary" });
      LampIcon({ color: "action" });
      LampIcon({ color: "disabled" });
      // It says something that no text says, so it has a name.
      LampIcon({ color: "success", titleAccess: "Repaired" });
    });
    Typography({ variant: "h5", as: "p" }, () => {
      SvgIcon("M4 11h12l-5-5 1.500-1.500L20 12l-7.500 7.500L11 18l5-5H4z", {
        fontSize: "inherit",
      });
      Typography(" As large as the text");
    });
    Button({ startIcon: () => LampIcon(), onClick: () => {} }, () =>
      Typography("As the button wants it"),
    );
  });
};
export default Sizes;
