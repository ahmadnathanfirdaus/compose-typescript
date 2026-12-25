import { mutableStateOf } from "../runtime/state.ts";
import { notePermissionAnswer } from "../permissions/permission-answers.ts";
import { DeviceState, rememberDeviceState } from "./device-state.ts";
import { sharedSource, type Join } from "./shared-source.ts";

export interface Location {
  latitude: number;
  longitude: number;
  /** The real place is within this many meters. */
  accuracyMeters: number;
  altitudeMeters: number | null;
  /** 0 = north, clockwise. null while standing still. */
  headingDegrees: number | null;
  speedMetersPerSecond: number | null;
  timeMillis: number;
}
export interface LocationOptions {
  /** "high" uses GPS: more precise, slower, and harder on the battery. Default: "balanced" */
  accuracy?: "high" | "balanced";
  /** Default: 15 seconds */
  timeoutMillis?: number;
  /** An older position is fine too, up to this age. Default: 0 */
  maxAgeMillis?: number;
}

const toLocation = ({ coords, timestamp }: GeolocationPosition): Location => ({
  latitude: coords.latitude, longitude: coords.longitude, accuracyMeters: coords.accuracy, altitudeMeters: coords.altitude,
  headingDegrees: Number.isNaN(coords.heading) ? null : coords.heading, speedMetersPerSecond: coords.speed, timeMillis: timestamp,
});
const toPositionOptions = ({ accuracy, timeoutMillis = 15_000, maxAgeMillis = 0 }: LocationOptions): PositionOptions =>
  ({ enableHighAccuracy: accuracy === "high", timeout: timeoutMillis, maximumAge: maxAgeMillis });

type Report = { position: GeolocationPosition } | { error: unknown };
const watches = new Map<string, Join<Report>>();
/** Composables that follow with the same options share one watch. */
const followPosition = (options: PositionOptions): Join<Report> => {
  const id = JSON.stringify(options);
  let join = watches.get(id);
  if (!join) {
    watches.set(id, (join = sharedSource<Report>((emit) => {
      const watch = navigator.geolocation.watchPosition((position) => emit({ position }), (error) => emit({ error }), options);
      return () => navigator.geolocation.clearWatch(watch);
    })));
  }
  return join;
};

class LocationState extends DeviceState {
  protected readonly subject = "your location";
  private readonly latest = mutableStateOf<Location | null>(null);
  private readonly waiting = mutableStateOf(0);
  private readonly following = mutableStateOf(false);
  private leave: (() => void) | null = null;

  constructor(private readonly options: LocationOptions) {
    super();
  }

  /** The last known position. null until the first answer. */
  get location(): Location | null { return this.latest.value; }
  /** Waiting for the person's answer or for the first position. */
  get isLocating(): boolean { return this.waiting.value > 0 || (this.following.value && !this.latest.value); }
  get isFollowing(): boolean { return this.following.value; }

  protected hasApi() { return Boolean(navigator.geolocation); }
  protected override onEnter() { return () => this.unfollow(); }

  /** The position once, or null with the reason in `error`. Call from a click the first time: it asks for permission. */
  readonly locate = async (): Promise<Location | null> => {
    this.waiting.value++;
    try {
      return await this.attempt(() => new Promise<Location>((resolve, reject) => navigator.geolocation.getCurrentPosition(
        (position) => resolve(this.receive(position)), reject, toPositionOptions(this.options),
      )));
    } finally {
      this.waiting.value--;
      this.noteRefusal();
    }
  };

  /** Keeps `location` up to date until unfollow(), or until the composable leaves. */
  readonly follow = (): void => {
    if (this.leave || !this.entered || !this.begin()) return;
    this.following.value = true;
    this.leave = followPosition(toPositionOptions(this.options))((report) => {
      if ("position" in report) {
        this.failure.value = null;
        this.receive(report.position);
        return;
      }
      // A timeout or a lost signal may pass; a refusal does not.
      if (this.fail(report.error).kind !== "denied") return;
      this.noteRefusal();
      this.unfollow();
    });
    // Refused before follow() got the way to leave.
    if (!this.following.value) this.unfollow();
  };

  readonly unfollow = (): void => {
    this.following.value = false;
    this.leave?.();
    this.leave = null;
  };

  private receive(position: GeolocationPosition): Location {
    notePermissionAnswer("geolocation", "granted");
    return (this.latest.value = toLocation(position));
  }
  private noteRefusal(): void {
    if (this.error?.kind === "denied") notePermissionAnswer("geolocation", "denied");
  }
}
export type { LocationState };

/** Options are only read when the state is created. */
export const rememberLocation = (options: LocationOptions = {}): LocationState => rememberDeviceState(() => new LocationState(options));
