const LIMIT = 500;

/** Whether two values look the same inside. Gives up on large ones, because it runs while the page works. */
export const hasSameContent = (a: unknown, b: unknown): boolean => {
  let left = LIMIT;
  const same = (x: unknown, y: unknown): boolean => {
    if (Object.is(x, y)) return true;
    if (left-- <= 0 || typeof x !== "object" || typeof y !== "object" || !x || !y) return false;
    const type = Object.getPrototypeOf(x) as unknown;
    if (type !== Object.getPrototypeOf(y)) return false;
    if (Array.isArray(x)) return x.length === (y as unknown[]).length && x.every((item, i) => same(item, (y as unknown[])[i]));
    if (x instanceof Date) return x.getTime() === (y as Date).getTime();
    if (type !== Object.prototype && type !== null) return false;
    const names = Object.keys(x);
    return names.length === Object.keys(y).length && names.every((name) => same((x as Record<string, unknown>)[name], (y as Record<string, unknown>)[name]));
  };
  return same(a, b);
};
