import { mutableStateOf } from "../runtime/state.ts";
import { remember } from "../runtime/remember.ts";
import type { Content } from "../runtime/composer.ts";
import { Alignment, Arrangement } from "../style/arrangement.ts";
import { Modifier } from "../style/modifier.ts";
import { Colors, Typography } from "../style/theme.ts";
import { Button } from "../ui/button/button.ts";
import type { WithModifier } from "../ui/element.ts";
import { Column } from "../ui/layout/flex.ts";
import { Text } from "../ui/text/text.ts";
import type { DeviceError } from "./device-error.ts";
import type { PermissionState } from "./types.ts";

export interface PermissionGateProps extends WithModifier {
  /** From rememberPermissionState(). */
  state: PermissionState;
  icon?: Content;
  title: string;
  /** Why the permission is needed. People see it before the browser asks, so they can decide knowingly. */
  reason: string;
  /** Text of the button that lets the browser ask. */
  askLabel: string;
  /** What to do after a refusal: only the settings of the browser can undo it. */
  deniedText: string;
  /** For browsers without this feature, or pages without HTTPS. */
  unsupportedText: string;
  /** What to say when asking failed for another reason, e.g. there is no camera. The English message of the error by default. */
  failedText?: (error: DeviceError) => string;
  /** Another way, such as uploading a file instead of taking a photo. Shown while there is no permission. */
  alternative?: Content;
}

/**
 * Shows the content once the permission is given, and explains what is needed until then.
 *
 *   const camera = rememberPermissionState("camera");
 *   PermissionGate({ state: camera, title: "Camera", reason: "To take a profile picture.", askLabel: "Allow camera", ... }, () => {
 *     CameraScreen();
 *   });
 */
export const PermissionGate = (p: PermissionGateProps, content: Content): void => {
  const { state } = p;
  const isAsking = remember(() => mutableStateOf(false));
  if (state.isGranted) return content();
  // The status is not known yet. Asking something the person already answered would be wrong.
  if (!state.isReady) return;
  const canAsk = state.status === "prompt";
  const ask = async () => {
    isAsking.value = true;
    try {
      await state.request();
    } finally {
      isAsking.value = false;
    }
  };

  Column({
    modifier: Modifier.fillMaxWidth().padding(24).css({ "text-align": "center" }).then(p.modifier),
    horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(12),
  }, () => {
    p.icon?.();
    Text(p.title, { as: "h2", style: Typography.title });
    Text(canAsk ? p.reason : state.status === "denied" ? p.deniedText : p.unsupportedText, {
      color: Colors.muted, modifier: Modifier.widthIn({ max: 420 }).attrs({ role: "status" }),
    });
    if (state.error) Text(p.failedText?.(state.error) ?? state.error.message, { color: Colors.error, modifier: Modifier.widthIn({ max: 420 }).attrs({ role: "alert" }) });
    if (canAsk) Button({ onClick: () => void ask(), loading: isAsking.value }, () => Text(p.askLabel));
    p.alternative?.();
  });
};
