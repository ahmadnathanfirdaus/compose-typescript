import {
  Image, Modifier, mutableStateOf, publicUrl, remember,
} from "compose-typescript";
import { Button, Modal, Paper, Typography } from "compose-typescript/material";

const Photo = () => {
  const isOpen = remember(() => mutableStateOf(false));
  const close = () => { isOpen.value = false; };
  Button({ variant: "outlined", onClick: () => { isOpen.value = true; } }, () =>
    Typography("Look at the photo"),
  );
  Modal({
    open: isOpen.value, onDismissRequest: close, contentDescription: "Photo",
    modifier: Modifier.width("min(560px, calc(100vw - 32px))"),
  }, () => Paper({
    elevation: 24, modifier: Modifier.css({ overflow: "hidden" }),
  }, () => {
    Image({
      src: publicUrl("/samples/hills.jpg"),
      contentDescription: "Hills in the evening",
      width: 1440, height: 720, modifier: Modifier.fillMaxWidth().height("auto"),
    });
    Button({ onClick: close, modifier: Modifier.margin(8) }, () =>
      Typography("Close"),
    );
  }));
};
export default Photo;
