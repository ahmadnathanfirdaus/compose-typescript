# Releasing

Two packages with the same version: `compose-typescript` here, and `create-compose-typescript` in `create/`.

## Once, on npmjs.com

For **each** of the two packages: Settings, "Trusted publishing", "GitHub Actions".

| Field | Value |
|---|---|
| Organization or user | `ahmadnathanfirdaus` |
| Repository | `compose-typescript` |
| Workflow filename | `publish.yml` |
| Environment name | `npm` |
| Allowed actions | leave as it is: only `npm stage publish` |

A connection that is not used within two days is dropped, so do this shortly before a release. Afterwards, "Publishing access" can be set to "Require two-factor authentication and disallow tokens".

In the settings of the repository on GitHub, "Environments", make `npm`, and allow only tags that match `v*`.

## Every version

1. `node scripts/set-version.mjs 0.2.1` writes the version everywhere.
2. Write what changed into `CHANGELOG.md`.
3. Commit, push to `main`, and wait until the checks are green.
4. `git tag v0.2.1 && git push origin v0.2.1`

`.github/workflows/publish.yml` runs all tests again and sends both packages to npm, where they wait. **Nobody can install them before you approve both**: on npmjs.com under "Staged Packages", or with `npm stage list` and `npm stage approve <id>`. It stops when a file has another version than the tag, or when `CHANGELOG.md` says nothing about it.

## By hand

It works without GitHub too: `npm publish` here, then in `create/`. The first command takes a moment, because it writes the type files.

## Afterwards

- `npm create compose-typescript@latest` in an empty folder, then `npm install` and `npm run dev`.
- The extension for VS Code has versions of its own: `vscode/PUBLISHING.md`.
