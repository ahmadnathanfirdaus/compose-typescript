import { mutableStateOf, remember, Alignment, Arrangement, Modifier, Column, Element, ExpandableContent, type Content, type WithModifier } from "../../framework.ts";
import type { DeviceError } from "../../device/index.ts";
import type { PermissionState } from "../../permissions/index.ts";
import { lookFor, lookModifier, type Look } from "../look/customize.ts";
import { fittingColors } from "../table/fitting-colors.ts";
import { plate } from "../look/relief.ts";
import { motionOf, type Animated } from "../overlay/theme-speed.ts";
import { Colors, Spacing, Typography } from "../theme/theme.ts";
import { Button } from "../button/button.ts";
import { Text } from "../text/text.ts";

/** `label` is the reason below the title. */
export type PermissionGateColors = "container" | "content" | "label" | "icon" | "error";
export interface PermissionGateLook extends Look<PermissionGateColors, "icon" | "title" | "text" | "error" | "button"> {}
declare module "../look/customize.ts" {
  interface ComponentLooks { permissionGate: PermissionGateLook }
}

/** `animationSpec` is for the message when asking failed. */
export interface PermissionGateProps extends WithModifier, PermissionGateLook, Animated {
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
export const PermissionGate = (props: PermissionGateProps, content: Content): void => {
  const p: PermissionGateProps = { ...props, ...lookFor("permissionGate", props) };
  const { parts = {}, icon } = p;
  const colors = fittingColors(p.colors);
  const { state } = p;
  const { error } = state;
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
    modifier: plate(colors.container).fillMaxWidth().padding(Spacing.extraLarge).color(colors.content ?? Colors.onSurface).css({ "text-align": "center" }).overrideWith(lookModifier(p)).overrideWith(p.modifier),
    horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(12),
  }, () => {
    if (icon) Element("div", { modifier: Modifier.color(colors.icon ?? Colors.muted).overrideWith(parts.icon) }, icon);
    Text(p.title, { as: "h2", style: Typography.title, modifier: parts.title });
    Text(canAsk ? p.reason : state.status === "denied" ? p.deniedText : p.unsupportedText, {
      color: colors.label ?? Colors.muted, modifier: Modifier.widthIn({ max: 420 }).attrs({ role: "status" }).overrideWith(parts.text),
    });
    ExpandableContent(error !== null, () => Text(p.failedText?.(error!) ?? error!.message, { color: colors.error ?? Colors.error, modifier: Modifier.widthIn({ max: 420 }).attrs({ role: "alert" }).overrideWith(parts.error) }), { animationSpec: motionOf(p, "fast") });
    if (canAsk) Button({ onClick: () => void ask(), loading: isAsking.value, modifier: parts.button }, () => Text(p.askLabel));
    p.alternative?.();
  });
};
