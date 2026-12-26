import { Arrangement, Column, Row } from "compose-typescript";
import { Button, Text } from "compose-typescript/ui";
import {
  rememberClipboard, rememberNetworkStatus, rememberPageVisibility, rememberShare,
} from "compose-typescript/device";

const ThisDevice = () => {
  const network = rememberNetworkStatus();
  const page = rememberPageVisibility();
  const clipboard = rememberClipboard();
  const share = rememberShare();
  const link = {
    title: "compose-typescript",
    url: "https://compose-typescript.example",
  };
  Column({ verticalArrangement: Arrangement.spacedBy(12) }, () => {
    Text(
      network.isOnline
        ? "Online"
        : "Offline. Turn the connection back on and this line changes.",
    );
    Text(page.isVisible ? "This tab is in front" : "This tab is hidden");
    Row({ wrap: true, horizontalArrangement: Arrangement.spacedBy(10) }, () => {
      Button(
        { variant: "outlined", onClick: () => void clipboard.writeText(link.url) },
        () => Text("Copy the address"),
      );
      Button({ variant: "outlined", onClick: () => void share.share(link) }, () =>
        Text("Share"),
      );
    });
  });
};
export default ThisDevice;
