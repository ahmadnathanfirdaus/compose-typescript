import { existsSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, join } from "node:path";

const FRAMEWORK_NAME = "compose-typescript";

const readPackage = (dir) => {
  try {
    return JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
  } catch {
    return null;
  }
};
/** Whoever writes composables names the framework, usually as a peer dependency. */
const usesFramework = (pkg) => Boolean(pkg?.peerDependencies?.[FRAMEWORK_NAME] ?? pkg?.dependencies?.[FRAMEWORK_NAME]);

/** Where a package is installed for code in `from`: in the nearest node_modules above it. */
const findPackage = (name, from) => {
  for (let dir = from; ; dir = dirname(dir)) {
    const found = join(dir, "node_modules", name);
    const pkg = readPackage(found);
    if (pkg) return { dir: found, pkg };
    if (dir === dirname(dir)) return null;
  }
};

/** Names of the installed packages with composables, also of those that such a package brings along. */
export const findComponentPackages = (root) => {
  const names = new Set();
  const visit = (pkg, dir, isApp) => {
    for (const name of Object.keys({ ...pkg.dependencies, ...pkg.peerDependencies, ...(isApp && pkg.devDependencies) })) {
      if (name === FRAMEWORK_NAME || names.has(name)) continue;
      const found = findPackage(name, dir);
      if (!found || !usesFramework(found.pkg)) continue;
      names.add(name);
      visit(found.pkg, found.dir, false);
    }
  };
  const app = readPackage(root);
  if (app) visit(app, root, true);
  return [...names];
};

const parentsOf = function* (file) {
  for (let dir = dirname(file); ; dir = dirname(dir)) {
    yield dir;
    if (dir === dirname(dir)) return;
  }
};

/**
 * Tells whether a file belongs to a package with composables that is not the app in `root`: one in node_modules, or one that is
 * linked, such as another folder of a workspace. Vite sees the real place of those, which has no node_modules in it.
 */
export const createPackageCheck = () => {
  const known = new Map();
  const isComponentPackage = (dir) => {
    if (!known.has(dir)) known.set(dir, usesFramework(readPackage(dir)));
    return known.get(dir);
  };
  return (file, root) => {
    const installed = /^.*\/node_modules\/(?:@[^/]+\/)?[^/]+/.exec(file)?.[0];
    if (installed) return isComponentPackage(installed);
    if (!isAbsolute(file)) return false;
    const dir = [...parentsOf(file)].find((folder) => existsSync(join(folder, "package.json")));
    return Boolean(dir) && dir !== root && isComponentPackage(dir);
  };
};
