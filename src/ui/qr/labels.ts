import type { DeviceErrorKind } from "../../permissions/index.ts";

/** Every word of the scanner, so an app can give them in the language of the page. */
export interface QrScannerLabels {
  /** Name of the area, for screen readers. */
  scanner: string;
  /** Name of the camera picture, for screen readers. */
  picture: string;
  /** Before the camera is on: what is going to happen. */
  intro: string;
  start: string;
  retry: string;
  starting: string;
  /** While it looks for a code. */
  aim: string;
  /** After a while without one. */
  hint: string;
  found: string;
  paused: string;
  /** On the button that goes on after a pause. */
  resume: string;
  light: string;
  otherCamera: string;
  /** Name of the list, on devices with more than two. */
  cameras: string;
  zoom: string;
  chooseImage: string;
  readingImage: string;
  noCodeInImage: string;
  imageNotReadable: string;
  close: string;
  error: Record<DeviceErrorKind, string>;
}

const didNotStart = "The camera did not start. Try again.";
export const QrScannerDefaults: { readonly labels: QrScannerLabels } = {
  labels: {
    scanner: "Code scanner", picture: "What the camera sees", intro: "Turn on the camera, and hold it over the code.", start: "Turn on camera", retry: "Try again",
    starting: "Starting the camera", aim: "Hold the code inside the frame", hint: "No code yet. Go closer, or give it more light.", found: "Code found",
    paused: "Paused", resume: "Scan again", light: "Light", otherCamera: "Use the other camera", cameras: "Camera", zoom: "Zoom",
    chooseImage: "Choose a picture instead", readingImage: "Reading the picture", noCodeInImage: "There is no code in this picture.",
    imageNotReadable: "This picture could not be opened.", close: "Close",
    error: {
      denied: "This page may not use the camera. Allow it in the settings of the browser, then try again.", "not-found": "No camera was found.",
      "in-use": "The camera is busy. Close the other app that uses it, then try again.", insecure: "The camera only works on a secure page (https).",
      unsupported: "This browser cannot scan with the camera.", timeout: didNotStart, unknown: didNotStart,
    },
  },
};
