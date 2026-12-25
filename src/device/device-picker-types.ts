/** The smallest useful part of APIs TypeScript does not know. Cast to the full type from a package when more is needed. */
export interface BluetoothDevice extends EventTarget {
  readonly id: string;
  readonly name?: string;
  readonly gatt?: { readonly connected: boolean; connect(): Promise<unknown>; disconnect(): void };
}
export interface BluetoothOptions {
  filters?: { services?: (string | number)[]; name?: string; namePrefix?: string }[];
  acceptAllDevices?: boolean;
  optionalServices?: (string | number)[];
}

export interface UsbDevice {
  readonly vendorId: number;
  readonly productId: number;
  readonly productName?: string;
  readonly manufacturerName?: string;
  readonly serialNumber?: string;
  readonly opened: boolean;
  open(): Promise<void>;
  close(): Promise<void>;
}
export interface UsbOptions {
  filters: { vendorId?: number; productId?: number; classCode?: number }[];
}

export interface SerialDevice extends EventTarget {
  readonly readable: ReadableStream<Uint8Array> | null;
  readonly writable: WritableStream<Uint8Array> | null;
  open(options: { baudRate: number }): Promise<void>;
  close(): Promise<void>;
}
export interface SerialOptions {
  filters?: { usbVendorId?: number; usbProductId?: number }[];
}

export interface HidDevice extends EventTarget {
  readonly vendorId: number;
  readonly productId: number;
  readonly productName: string;
  readonly opened: boolean;
  open(): Promise<void>;
  close(): Promise<void>;
  sendReport(reportId: number, data: BufferSource): Promise<void>;
}
export interface HidOptions {
  filters: { vendorId?: number; productId?: number; usagePage?: number; usage?: number }[];
}

export interface NfcRecord {
  readonly recordType: string;
  readonly mediaType?: string;
  readonly data?: DataView;
}
export interface NfcTag {
  readonly serialNumber: string;
  readonly records: readonly NfcRecord[];
}

/** What each kind asks for, and what the person picks. */
export interface DevicePickerKinds {
  bluetooth: { options: BluetoothOptions; result: BluetoothDevice };
  usb: { options: UsbOptions; result: UsbDevice };
  serial: { options: SerialOptions | undefined; result: SerialDevice };
  hid: { options: HidOptions; result: HidDevice };
  /** Gives access to every connected instrument at once. */
  midi: { options: { sysex?: boolean } | undefined; result: MIDIAccess };
  /** Waits until a tag is held against the phone. */
  nfc: { options: undefined; result: NfcTag };
}
export type DevicePickerKind = keyof DevicePickerKinds;
