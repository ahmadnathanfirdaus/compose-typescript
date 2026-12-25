/**
 * Links the framework into node_modules, so `import ... from "compose-typescript"` works here as in any app.
 * This site lives inside the repository of the framework: a `file:` dependency would copy the folder into itself,
 * and `bun link` would need a step on every computer.
 */
import { lstat, mkdir, rm, symlink } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const framework = fileURLToPath(new URL("../..", import.meta.url));
const modules = fileURLToPath(new URL("../node_modules", import.meta.url));
const link = `${modules}/compose-typescript`;

await mkdir(modules, { recursive: true });
if ((await lstat(link).catch(() => null))?.isSymbolicLink()) await rm(link);
// Relative, so the folder can be moved. Windows only lets everyone make junctions, and those need a full path.
if (process.platform === "win32") await symlink(framework, link, "junction");
else await symlink("../..", link);
