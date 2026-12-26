# compose-typescript/pwa

## Composables that return a value

```text
rememberAppBadge(count: number): AppBadge
rememberAppUpdate(): AppUpdate
rememberInstallPrompt(): InstallPrompt
rememberPushSubscription(options): PushSubscriptionState
rememberPushSubscription options: publicKey: string | (() => Promise<string>); save: (subscription: PushSubscriptionJSON) => Promise<unknown>; remove: (subscription: PushSubscriptionJSON) => Promise<unknown>; owner?: string | number
rememberQueuedRequests(): QueuedRequests
```

## Functions, classes, and constants

```text
QUEUED_HEADER: "X-Compose-Typescript-Queued"
clearStoredData(): Promise<void>
setAppBadge(count: number): Promise<boolean>
```

## Types

```text
type AppBadge: isSupported: boolean
type AppUpdate: isReady: boolean; isApplying: boolean; apply?: () => Promise<void>
type InstallGuide = "ios" | "ios-open-safari" | "mac-safari"
type InstallPrompt: canInstall: boolean; guide: "ios" | "ios-open-safari" | "mac-safari"; isInstalled: boolean; install?: () => Promise<"accepted" | "dismissed" | "unavailable">
type PushError: kind: "unsupported" | "insecure" | "needs-install" | "no-worker" | "denied" | "save-failed" | "failed"; message: string; cause?: unknown
type PushSubscriptionState: isReady: boolean; unsupportedReason: PushError | null; isSupported: boolean; isSubscribed: boolean; isDenied: boolean; isBusy: boolean; error: PushError | null; subscribe?: () => Promise<boolean>; unsubscribe?: () => Promise<boolean>
type QueuedRequests: count: number
```

Types of options that are written out above: PushSubscriptionOptions
