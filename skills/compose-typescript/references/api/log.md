# compose-typescript/log

## Functions, classes, and constants

```text
Log.v(tag: string, message: LogMessage, details: unknown[])
Log.d(tag: string, message: LogMessage, details: unknown[])
Log.i(tag: string, message: LogMessage, details: unknown[])
Log.w(tag: string, message: LogMessage, details: unknown[])
Log.e(tag: string, message: LogMessage, details: unknown[])
Log.isLoggable(level: "d" | "e" | "i" | "v" | "w", tag?: string): boolean
Log.setLevel(threshold: "d" | "e" | "i" | "none" | "v" | "w", tag?: string)
addLogTarget(target: LogTarget): () => void
configureLog(options)
configureLog options: level?: "d" | "e" | "i" | "none" | "v" | "w"; tags?: Readonly<Record<string, LogThreshold>>; targets?: readonly LogTarget[]; redact?: readonly string[]
consoleLogTarget(options?: { level?: "d" | "e" | "i" | "none" | "v" | "w"; json?: boolean }): LogTarget
flushLog(): Promise<void>
logErrors(options?: { tag?: string }): () => void
memoryLogTarget(options?: { level?: "d" | "e" | "i" | "none" | "v" | "w"; limit?: number }): MemoryLogTarget
serverLogTarget(options): LogTarget
serverLogTarget options: url: string; level?: "d" | "e" | "i" | "none" | "v" | "w"; headers?: () => Record<string, string>; intervalMillis?: number; maxWaiting?: number
toPlain(value: unknown): Plain
```

## Types

```text
type ConsoleLogOptions: level?: "d" | "e" | "i" | "none" | "v" | "w"; json?: boolean
type LogEntry: level: "d" | "e" | "i" | "v" | "w"; tag: string; message: string; details: readonly unknown[]; time: number
type LogLevel = "v" | "d" | "i" | "w" | "e"
type LogMessage = string | (() => string)
type LogTarget: write(entry: LogEntry): void; level?: LogThreshold; isOnDevice?: boolean; flush?(): Promise<void>
type LogThreshold = LogLevel | "none"
type MemoryLogTarget: readonly entries: readonly LogEntry[]; clear(): void
type Plain = string | number | boolean | null | Plain[] | { [name: string]: Plain }
```

Types of options that are written out above: LogConfig, ServerLogOptions
