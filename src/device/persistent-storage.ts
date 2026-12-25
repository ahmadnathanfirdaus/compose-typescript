import { mutableStateOf } from "../runtime/state.ts";
import { notePermissionAnswer } from "../permissions/permission-answers.ts";
import { DeviceState, rememberDeviceState } from "./device-state.ts";

class PersistentStorageState extends DeviceState {
  protected readonly subject = "persistent storage";
  private readonly persisted = mutableStateOf(false);
  private readonly estimate = mutableStateOf<StorageEstimate>({});

  /** true when the browser promises not to clear the data of this site by itself. */
  get isPersisted(): boolean { return this.persisted.value; }
  /** An estimate: browsers blur it for privacy. null while unknown. */
  get usageBytes(): number | null { return this.estimate.value.usage ?? null; }
  get quotaBytes(): number | null { return this.estimate.value.quota ?? null; }

  protected hasApi() { return Boolean(navigator.storage?.persist); }
  protected override onEnter() { void this.refresh(); }

  /** Firefox asks the person; Chrome and Safari decide by themselves, by how much the site is used. */
  readonly persist = async (): Promise<boolean> => {
    const granted = await this.attempt(() => navigator.storage.persist());
    if (granted !== null) notePermissionAnswer("persistent-storage", granted ? "granted" : "denied");
    await this.refresh();
    return granted ?? false;
  };

  /** Reads the usage again, e.g. after saving something large. */
  readonly refresh = async (): Promise<void> => {
    const { storage } = navigator;
    if (!storage?.persist) return;
    const [persisted, estimate] = await Promise.all([
      storage.persisted().catch(() => false), storage.estimate?.().catch(() => ({})) ?? {},
    ]);
    if (!this.entered) return;
    this.persisted.value = persisted;
    this.estimate.value = estimate;
  };
}
export type { PersistentStorageState };

export const rememberPersistentStorage = (): PersistentStorageState => rememberDeviceState(() => new PersistentStorageState());
