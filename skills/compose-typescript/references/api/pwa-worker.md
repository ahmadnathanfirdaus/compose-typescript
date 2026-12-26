# compose-typescript/pwa/worker

## Functions, classes, and constants

```text
installWorker(options?: { push?: PushOptions }, scope?: WorkerScope)
prefixOf(base: string): string
```

## Types

```text
type PushMessage: title: string; body?: string; iconUrl?: string; href?: string; tag?: string; badgeCount?: number
type PushOptions: toNotification?: (payload: unknown) => PushMessage; onSubscriptionChange?: (subscription: PushSubscriptionJSON, old: PushSubscriptionJSON | null) => Promise<unknown>
type WorkerOptions: push?: PushOptions
```
