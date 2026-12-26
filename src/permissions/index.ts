export { rememberMultiplePermissionsState, rememberPermissionState } from "./remember-permission.ts";
export type { DeviceError, DeviceErrorKind } from "./device-error.ts";
export type { MultiplePermissionsState, PermissionName, PermissionState, PermissionStatus } from "./types.ts";

/** Until 0.3.0, what people see is also here. It moved to the design system. */
export {
  /** @deprecated Import it from "compose-typescript/ui". */ PermissionGate,
  /** @deprecated Import it from "compose-typescript/ui". */ type PermissionGateProps,
} from "../ui/permissions/index.ts";
