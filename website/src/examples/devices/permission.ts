import { Arrangement, Column, Modifier } from "compose-typescript";
import { Button, Text, PermissionGate } from "compose-typescript/ui";
import { CameraPreview, rememberCamera } from "compose-typescript/device";
import { rememberPermissionState } from "compose-typescript/permissions";

const Mirror = () => {
  const permission = rememberPermissionState("camera");
  const camera = rememberCamera({ facing: "front" });
  Text("A mirror, for browsers with a camera.", { as: "p" });
  PermissionGate(
    {
      state: permission,
      title: "Your camera",
      reason: "To show you to yourself. The picture stays in this window.",
      askLabel: "Allow the camera",
      deniedText:
        "The camera is blocked. The settings of this site can change that.",
      unsupportedText: "This browser gives no camera to this page.",
    },
    () => {
      Column(
        {
          modifier: Modifier.fillMaxWidth(),
          verticalArrangement: Arrangement.spacedBy(12),
        },
        () => {
          if (camera.isActive)
            CameraPreview({
              camera,
              contentDescription: "Your camera",
              modifier: Modifier.fillMaxWidth().widthIn({ max: 360 }),
            });
          Button(
            {
              onClick: () =>
                camera.isActive ? camera.stop() : void camera.start(),
            },
            () => Text(camera.isActive ? "Stop" : "Start"),
          );
          if (camera.error) Text(camera.error.message);
        },
      );
    },
  );
};
export default Mirror;
