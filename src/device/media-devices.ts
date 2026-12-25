import { mutableStateOf } from "../runtime/state.ts";
import { structuralEqualityPolicy } from "../runtime/state-policy.ts";
import { sharedSource } from "./shared-source.ts";

export interface MediaDevice {
  id: string;
  /** The browser only gives names after permission; before that this is "Camera 1" and so on. */
  label: string;
}
const listOf = () => mutableStateOf<MediaDevice[]>([], structuralEqualityPolicy());
export const cameraDevices = listOf();
export const microphoneDevices = listOf();

export const refreshMediaDevices = async (): Promise<void> => {
  const found = await navigator.mediaDevices.enumerateDevices().catch(() => null);
  if (!found) return;
  const pick = (kind: MediaDeviceKind, name: string) => found.filter((d) => d.kind === kind)
    .map((d, i) => ({ id: d.deviceId, label: d.label || `${name} ${i + 1}` }));
  cameraDevices.value = pick("videoinput", "Camera");
  microphoneDevices.value = pick("audioinput", "Microphone");
};

/** Keeps both lists up to date when something is plugged in or out. */
export const followMediaDevices = sharedSource<void>(() => {
  const { mediaDevices } = navigator;
  const refresh = () => void refreshMediaDevices();
  mediaDevices.addEventListener?.("devicechange", refresh);
  refresh();
  return () => {
    mediaDevices.removeEventListener?.("devicechange", refresh);
    cameraDevices.value = microphoneDevices.value = [];
  };
});
