import {
  Modifier, key, mutableStateOf, remember, rememberElementRef, type Content,
} from "compose-typescript";
import {
  Box, Fade, Grow, Paper, Slide, Stack, Switch, Typography, Zoom,
} from "compose-typescript/material";

const Four = () => {
  const isOpen = remember(() => mutableStateOf(true));
  const room = rememberElementRef<HTMLElement>();
  const sheet = (name: string): Content => () =>
    Paper({ elevation: 3, modifier: Modifier.padding(16) }, () => Typography(name));
  const open = isOpen.value;
  const all = {
    Fade: () => Fade(open, sheet("Fade")),
    Grow: () => Grow(open, sheet("Grow")),
    Zoom: () => Zoom(open, sheet("Zoom")),
    Slide: () =>
      Slide(open, sheet("Slide"), {
        direction: "up",
        container: () => room.current,
      }),
  };
  Switch({
    label: "Show",
    checked: open,
    onCheckedChange: (on) => (isOpen.value = on),
  });
  Box(
    { modifier: Modifier.ref(room).padding(8).css({ overflow: "hidden" }) },
    () => {
      Stack({ direction: "row", spacing: 2, wrap: true }, () => {
        for (const [name, draw] of Object.entries(all)) key(name, () => {
          Box({ modifier: Modifier.width(88).height(64) }, draw);
        });
      });
    },
  );
};
export default Four;
