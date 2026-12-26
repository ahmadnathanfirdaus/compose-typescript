# Publishing the extension

Two stores: the **Visual Studio Marketplace** for VS Code, and **Open VSX** for Cursor and others. After the first time, a tag is enough, and no password or token is stored anywhere. Checked against the documentation of both stores on 2026-12-26.

## Once: a name

Choose one name for both stores, such as `ahmadnathanfirdaus`. It becomes a part of the address and cannot be changed later. Write it into `vscode/package.json`, in the place of `PLACEHOLDER-PUBLISHER`:

```json
"publisher": "the-name"
```

## Once: Visual Studio Marketplace

1. Open <https://marketplace.visualstudio.com/manage> and sign in with a Microsoft account.
2. "Create publisher". **ID** is the name from above. **Name** is what people see.
3. Make the file: in `vscode/`, run `bun install` and `bun run package`. This writes `compose-typescript.vsix`.
4. On the page of the publisher, choose "New extension", "Visual Studio Code", and upload the file. This needs no token. It is checked for a few minutes.
5. Open "Trusted Publishing" on the same page, and create a policy:

   | Field | Value |
   |---|---|
   | Repository owner | `ahmadnathanfirdaus` |
   | Repository | `compose-typescript` |
   | Workflow filename | `vscode.yml` |
   | Environment | `vscode-extension` |

The documentation does not say whether the very first version can come from GitHub too. Uploading it by hand works in any case.

## Once: Open VSX

1. Make an account at <https://accounts.eclipse.org/user/register>. Write your GitHub name into the field for it.
2. Sign in at <https://open-vsx.org> with GitHub. In "Settings", "Profile", choose "Log in with Eclipse", then "Show Publisher Agreement", and agree.
3. In "Settings", "Access Tokens", generate a token. It is needed for the first version only.
4. In `vscode/`, with the file from above. Type the token yourself, and do not put it into a file:

   ```bash
   npx ovsx create-namespace the-name -p <token>
   npx ovsx publish compose-typescript.vsix -p <token>
   ```

5. Ask to become the owner of the namespace. Whoever creates one is only a contributor, and trusted publishing needs the owner. Open an issue at <https://github.com/EclipseFdn/open-vsx.org/issues>. This can take some days.
6. When you are the owner: "Settings", "Trusted Publishers", the namespace, "GitHub Actions", with the same four values as above.
7. Delete the access token.

Until step 5 is done, the job `open-vsx` fails, and the one for the Marketplace does not mind. Later versions can go out by hand in the meantime, as in step 4.

## Once: GitHub

In the settings of the repository, "Environments", make `vscode-extension`. Under "Deployment branches and tags", allow only tags that match `vscode-v*`. With "Required reviewers", nothing goes out before you say yes.

## Every version

1. When something public changed in the framework, on the websites, or in the templates: `bun run catalog`.
2. Write the new version into `vscode/package.json`, and what changed into `vscode/CHANGELOG.md`.
3. Commit, and wait until the checks are green on `main`. The pictures in the README come from there, so it has to be `main`.
4. `git tag vscode-v0.2.1 && git push origin vscode-v0.2.1`

`.github/workflows/vscode.yml` then runs all tests, also inside of real editors, and publishes the same file to both stores. It stops when the tag and the version differ, when the publisher is still the placeholder, or when the catalog is out of date. If one store fails, run only that job again.

A version number can be used once, also when it is deleted later.

## Working on it

| Command in `vscode/` | |
|---|---|
| `bun install` | Also in the folder above, because the rules for composables come from there |
| `bun run build` | Writes `dist/extension.js`. With `--watch` it goes on |
| `bun run test` | Every command, on short code and on all examples of this repository |
| `bun run test:editor` | Inside of a real VS Code, which is downloaded once. Needs Node 24.5. Also takes a version, and `--typescript-7` |
| `bun run catalog` | Reads names, types, pages, colors, and templates again, into `src/catalog/catalog.generated.json` |

To try it by hand: `code --extensionDevelopmentPath="$PWD" <folder>`.
