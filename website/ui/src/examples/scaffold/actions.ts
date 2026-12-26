import { Column, Icon, Modifier } from "compose-typescript";
import {
  BottomAppBar, Button, FloatingActionButton, IconButton, Text, TopAppBar,
} from "compose-typescript/ui";

const ICONS = {
  back: ["M19 12H5", "M12 19l-7-7 7-7"],
  crop: ["M7 3v14h14", "M3 7h14v14"],
  turn: ["M20 12a8 8 0 1 1-3-6", "M20 4v5h-5"],
  check: "M5 12l5 5 9-10",
};

const EditPhoto = () => {
  Column(
    { modifier: Modifier.fillMaxWidth(), horizontalAlignment: "stretch" },
    () => {
      TopAppBar({
        title: "Edit photo",
        titleAs: "p",
        variant: "centerAligned",
        scrollBehavior: "none",
        navigationIcon: () =>
          IconButton({ contentDescription: "Back", onClick: () => {} }, () =>
            Icon(ICONS.back),
          ),
        actions: () =>
          Button({ variant: "text", onClick: () => {} }, () => Text("Reset")),
      });
      Text("The photo goes here.", {
        modifier: Modifier.padding({ horizontal: 16, vertical: 48 }),
      });
      BottomAppBar(
        {
          label: "Tools",
          modifier: Modifier.position("relative"),
          floatingActionButton: () =>
            FloatingActionButton(
              { contentDescription: "Done", shadowElevation: 0, onClick: () => {} },
              () => Icon(ICONS.check),
            ),
        },
        () => {
          IconButton({ contentDescription: "Crop", onClick: () => {} }, () =>
            Icon(ICONS.crop),
          );
          IconButton({ contentDescription: "Turn", onClick: () => {} }, () =>
            Icon(ICONS.turn),
          );
        },
      );
    },
  );
};
export default EditPhoto;
