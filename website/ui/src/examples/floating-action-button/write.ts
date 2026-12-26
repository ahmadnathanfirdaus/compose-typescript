import { Arrangement, Icon, Row } from "compose-typescript";
import {
  ExtendedFloatingActionButton, FloatingActionButton,
} from "compose-typescript/ui";

const PEN = "M5 19l1-4L16 5l3 3L9 18z";

const Write = () => {
  Row(
    {
      wrap: true,
      horizontalArrangement: Arrangement.spacedBy(20),
      verticalAlignment: "center",
    },
    () => {
      FloatingActionButton(
        { contentDescription: "Write", size: "small", onClick: () => {} },
        () => Icon(PEN),
      );
      FloatingActionButton({ contentDescription: "Write", onClick: () => {} }, () =>
        Icon(PEN),
      );
      ExtendedFloatingActionButton({
        text: "Write",
        icon: () => Icon(PEN),
        onClick: () => {},
      });
    },
  );
};
export default Write;
