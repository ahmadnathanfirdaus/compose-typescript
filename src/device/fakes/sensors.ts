import { replaceInBrowser } from "../../permissions/replace-browser.ts";
import type { Axes, DeviceMotion } from "../device-motion.ts";
import type { DeviceOrientation } from "../device-orientation.ts";

export interface FakeSensors {
  move(motion: Partial<DeviceMotion>): void;
  turn(orientation: Partial<DeviceOrientation>): void;
}
/** Combine with createFakePermissions({ motion: "prompt" }), created first, for an iPhone that asks. */
export const createFakeSensors = (): FakeSensors => {
  replaceInBrowser(window, "isSecureContext", true);
  for (const name of ["DeviceMotionEvent", "DeviceOrientationEvent"]) {
    if (!(name in window)) replaceInBrowser(window, name, class extends Event {});
  }
  const send = (name: string, values: object) => window.dispatchEvent(Object.assign(new Event(name), values));
  const spin = (axes?: Axes | null) => axes && { beta: axes.x, gamma: axes.y, alpha: axes.z };
  return {
    move: ({ acceleration = null, accelerationWithGravity = null, rotationRate }) =>
      void send("devicemotion", { acceleration, accelerationIncludingGravity: accelerationWithGravity, rotationRate: spin(rotationRate) ?? null }),
    turn: ({ alpha = null, beta = null, gamma = null, headingDegrees }) =>
      void send("deviceorientation", { alpha, beta, gamma, absolute: false, ...(headingDegrees != null && { webkitCompassHeading: headingDegrees }) }),
  };
};
