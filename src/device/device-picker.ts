import { mutableStateOf } from "../runtime/state.ts";
import type { DevicePickerKind, DevicePickerKinds, NfcTag } from "./device-picker-types.ts";
import { DeviceState, rememberDeviceState } from "./device-state.ts";

type Options<K extends DevicePickerKind> = DevicePickerKinds[K]["options"];
type Result<K extends DevicePickerKind> = DevicePickerKinds[K]["result"];

interface Chooser<O, R> {
  requestDevice(options: O): Promise<R>;
}
type HardwareNavigator = Navigator & {
  bluetooth?: Chooser<Options<"bluetooth">, Result<"bluetooth">>;
  usb?: Chooser<Options<"usb">, Result<"usb">>;
  hid?: Chooser<Options<"hid">, Result<"hid">[]>;
  serial?: { requestPort(options?: Options<"serial">): Promise<Result<"serial">> };
};
const hardware = () => navigator as unknown as HardwareNavigator;

interface NfcReadingEvent extends Event {
  serialNumber: string;
  message: { records: NfcTag["records"] };
}
interface NfcReader extends EventTarget {
  scan(options: { signal: AbortSignal }): Promise<void>;
}
type NfcWindow = Window & { NDEFReader?: new () => NfcReader };

/** Scanning ends with the first tag, or with the signal. */
const readTag = async (signal: AbortSignal): Promise<NfcTag> => {
  const scan = new AbortController();
  const reader = new (window as NfcWindow).NDEFReader!();
  const tag = new Promise<NfcTag>((resolve, reject) => {
    reader.addEventListener("reading", (event) => {
      const { serialNumber, message } = event as NfcReadingEvent;
      resolve({ serialNumber, records: message.records });
    });
    signal.addEventListener("abort", () => reject(signal.reason));
  });
  tag.catch(() => {}); // scan() may fail first, and then nobody waits for the tag
  try {
    await reader.scan({ signal: AbortSignal.any([signal, scan.signal]) });
    return await tag;
  } finally {
    scan.abort();
  }
};

interface Driver<K extends DevicePickerKind> {
  subject: string;
  hasApi(): boolean;
  /** null when the person closed the list. */
  pick(options: Options<K>, signal: AbortSignal): Promise<Result<K> | null>;
}
const DRIVERS: { [K in DevicePickerKind]: Driver<K> } = {
  bluetooth: { subject: "Bluetooth", hasApi: () => Boolean(hardware().bluetooth), pick: (o) => hardware().bluetooth!.requestDevice(o) },
  usb: { subject: "USB", hasApi: () => Boolean(hardware().usb), pick: (o) => hardware().usb!.requestDevice(o) },
  serial: { subject: "port serial", hasApi: () => Boolean(hardware().serial), pick: (o) => hardware().serial!.requestPort(o) },
  hid: {
    subject: "HID devices", hasApi: () => Boolean(hardware().hid),
    pick: async (o) => (await hardware().hid!.requestDevice(o))[0] ?? null,
  },
  midi: { subject: "MIDI", hasApi: () => Boolean(navigator.requestMIDIAccess), pick: (o) => navigator.requestMIDIAccess(o) },
  nfc: { subject: "NFC", hasApi: () => "NDEFReader" in window, pick: (_, signal) => readTag(signal) },
};

class DevicePickerState<K extends DevicePickerKind> extends DeviceState {
  protected readonly subject: string;
  private readonly picked = mutableStateOf<Result<K> | null>(null);
  private readonly picking = mutableStateOf(false);
  private readonly driver: Driver<K>;
  private job: AbortController | null = null;

  constructor(readonly kind: K) {
    super();
    this.driver = DRIVERS[kind] as unknown as Driver<K>;
    this.subject = this.driver.subject;
  }

  /** The last one picked. Opening and closing its connection is up to the caller. */
  get device(): Result<K> | null { return this.picked.value; }
  get isPicking(): boolean { return this.picking.value; }

  protected hasApi() { return this.driver.hasApi(); }
  protected override onEnter() { return () => this.cancel(); }

  /** Opens the browser's own list; only from a click. null without an `error` means the person closed it. */
  readonly pick = async (...[options]: undefined extends Options<K> ? [options?: Options<K>] : [options: Options<K>]): Promise<Result<K> | null> => {
    this.cancel();
    if (!this.begin()) return null;
    const job = (this.job = new AbortController());
    this.picking.value = true;
    try {
      const device = await this.driver.pick(options as Options<K>, job.signal);
      if (job.signal.aborted) return null;
      if (device) this.picked.value = device;
      return device;
    } catch (e) {
      // Closing the list is reported as "nothing found".
      if (!job.signal.aborted && (e as DOMException)?.name !== "NotFoundError") this.fail(e);
      return null;
    } finally {
      if (this.job === job) this.cancel();
    }
  };

  /** Stops waiting for an NFC tag. The list of the browser itself can only be closed by the person. */
  readonly cancel = (): void => {
    this.job?.abort();
    this.job = null;
    this.picking.value = false;
  };
}
export type { DevicePickerState };

/** Hardware next to the device. Mostly Chrome and Edge only, so check isSupported before showing a button. */
export const rememberDevicePicker = <K extends DevicePickerKind>(kind: K): DevicePickerState<K> =>
  rememberDeviceState(() => new DevicePickerState(kind));
