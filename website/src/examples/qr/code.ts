import {
  Arrangement, Column, Link, mutableStateOf, remember,
} from "compose-typescript";
import { TextField } from "compose-typescript/ui";
import { BasicText } from "compose-typescript";
import { QrCode, fitsQrCode } from "compose-typescript/qr";

const ShareCode = () => {
  const address = remember(() => mutableStateOf("https://example.com/menu"));
  Column({ verticalArrangement: Arrangement.spacedBy(16) }, () => {
    TextField({
      label: "Address",
      value: address.value,
      onValueChange: (text) => (address.value = text),
      error: fitsQrCode(address.value) ? null : "This is too long for a code.",
    });
    if (address.value && fitsQrCode(address.value)) {
      QrCode({
        text: address.value,
        contentDescription: "Code with this address",
        dots: "rounded",
      });
    }
    Link({ href: "https://example.com/menu" }, () =>
      BasicText("The same as a link, for people who cannot scan"),
    );
  });
};
export default ShareCode;
