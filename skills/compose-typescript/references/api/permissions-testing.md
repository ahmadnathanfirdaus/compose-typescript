# compose-typescript/permissions/testing

## Functions, classes, and constants

```text
createFakePermissions(initial?: Partial<Record<PermissionName, PermissionStatus>>, options?: { unknownNames?: PermissionName[]; insecure?: boolean }): FakePermissions
refusal(): DOMException
replaceInBrowser(target: object, name: string, value: unknown)
restoreBrowser()
```

## Types

```text
type FakeAnswer = "granted" | "denied" | "dismissed"
type FakePermissions: readonly asked: PermissionName[]; answer(name: PermissionName, answer: FakeAnswer): void; set(name: PermissionName, status: Known): void; statusOf(name: PermissionName): PermissionStatus; ask(name: PermissionName): Promise<boolean>
type FakePermissionsOptions: unknownNames?: PermissionName[]; insecure?: boolean
```
