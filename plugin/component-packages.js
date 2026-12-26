import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";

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

/** Tells whether a file belongs to an installed package with composables. */
export const createPackageCheck = () => {
  const known = new Map();
  return (file) => {
    const dir = /^.*\/node_modules\/(?:@[^/]+\/)?[^/]+/.exec(file)?.[0];
    if (!dir) return false;
    if (!known.has(dir)) known.set(dir, usesFramework(readPackage(dir)));
    return known.get(dir);
  };
};
