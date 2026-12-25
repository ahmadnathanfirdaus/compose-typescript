import { findComposableCalls } from "./transform-composables.js";

/**
 * Keeps call-site keys stable while a file is edited in dev.
 *
 * Every version of a file is reduced to a tree of composable calls. A new version is aligned with the
 * previous one, and calls that match keep their number. New calls get a number that was never used
 * before, so state can be lost when a match is unclear, but it can never end up in another composable.
 */

// remember* and *Effect own state or running work. Editing one restarts just that one.
const isStateful = (callee) => /^remember([A-Z]|$)/.test(callee) || /Effect$/.test(callee);

const declaredName = (node) => (node.type === "FunctionDeclaration" ? node.id?.name : null);

/** Calls nested in their enclosing call, and at the top level in the declaration that contains them. */
const buildTree = (ast, code) => {
  const names = new Map(); // call node -> variable it initializes
  const owners = []; // top-level declarations
  const collectNames = (node) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) return node.forEach(collectNames);
    if (node.type === "VariableDeclarator" && node.init) names.set(node.init, code.slice(node.id.start, node.id.end));
    for (const k in node) if (k !== "type" && k !== "start" && k !== "end") collectNames(node[k]);
  };
  collectNames(ast);

  for (const statement of ast.body) {
    const node = statement.declaration ?? statement;
    if (node.type === "VariableDeclaration") {
      for (const d of node.declarations) owners.push({ label: code.slice(d.id.start, d.id.end), start: d.start, end: d.end });
    } else {
      owners.push({ label: declaredName(node) ?? node.type, start: node.start, end: node.end });
    }
  }

  const roots = owners.map((o) => ({ callee: "", label: o.label, source: "", start: o.start, end: o.end, children: [] }));
  for (const node of findComposableCalls(ast)) {
    const item = {
      callee: node.callee.name, label: names.get(node) ?? "", source: code.slice(node.start, node.end),
      start: node.start, end: node.end, node, children: [], id: -1,
    };
    let parent = roots.find((r) => r.start <= node.start && node.end <= r.end);
    for (let inner = parent; inner; ) {
      parent = inner;
      inner = inner.children.find((c) => c.start <= node.start && node.end <= c.end);
    }
    parent.children.push(item);
  }
  return roots;
};

const exact = (x) => `${x.callee}|${x.label}|${x.source}`;

/** Longest common subsequence of two lists, compared by `keyOf`. Returns matching index pairs. */
const commonSequence = (a, b, keyOf) => {
  const [ka, kb] = [a.map(keyOf), b.map(keyOf)];
  const size = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      size[i][j] = ka[i] === kb[j] ? size[i + 1][j + 1] + 1 : Math.max(size[i + 1][j], size[i][j + 1]);
    }
  }
  const pairs = [];
  for (let i = 0, j = 0; i < a.length && j < b.length; ) {
    if (ka[i] === kb[j]) pairs.push([i++, j++]);
    else if (size[i + 1][j] >= size[i][j + 1]) i++;
    else j++;
  }
  return pairs;
};

const groupBy = (items, keyOf) => {
  const groups = new Map();
  for (const x of items) groups.set(keyOf(x), [...(groups.get(keyOf(x)) ?? []), x]);
  return groups;
};

const matchSiblings = (before, after) => {
  const matches = new Map(); // new item -> old item
  const pairs = commonSequence(before, after, exact);
  for (const [i, j] of pairs) matches.set(after[j], before[i]);

  /** Pairs up the leftovers, but only where both sides have equally many candidates. */
  const pairLeftovers = (olds, news, keyOf) => {
    const taken = new Set(matches.values());
    const oldGroups = groupBy(olds.filter((x) => !taken.has(x)), keyOf);
    for (const [k, candidates] of groupBy(news.filter((x) => !matches.has(x)), keyOf)) {
      const previous = oldGroups.get(k);
      if (previous?.length === candidates.length) candidates.forEach((x, n) => matches.set(x, previous[n]));
    }
  };

  // Moved without being edited.
  pairLeftovers(before, after, exact);

  // Edited in place: look only between two neighbours that did match.
  const bounds = [[-1, -1], ...pairs, [before.length, after.length]];
  for (let n = 1; n < bounds.length; n++) {
    const olds = before.slice(bounds[n - 1][0] + 1, bounds[n][0]);
    const news = after.slice(bounds[n - 1][1] + 1, bounds[n][1]);
    // A renamed variable keeps its state, an edited calculation does not.
    pairLeftovers(olds.filter((x) => isStateful(x.callee)), news.filter((x) => isStateful(x.callee)), (x) => `${x.callee}|${x.source}`);
    pairLeftovers(olds.filter((x) => !isStateful(x.callee)), news.filter((x) => !isStateful(x.callee)), (x) => x.callee);
  }
  return matches;
};

/** One tracker per dev server environment. `assign` returns the number for every call in the new version. */
export const createKeyTracker = () => {
  const files = new Map();

  return {
    assign(file, ast, code) {
      const previous = files.get(file) ?? { roots: [], nextId: 0 };
      let { nextId } = previous;
      const ids = new Map();

      const visit = (before, after, matches) => {
        for (const item of after) {
          const old = matches.get(item);
          item.id = old ? old.id : nextId++;
          ids.set(item.node, item.id);
          const olds = old?.children ?? [];
          visit(olds, item.children, matchSiblings(olds, item.children));
        }
      };
      const roots = buildTree(ast, code);
      for (const root of roots) {
        const olds = previous.roots.find((r) => r.label === root.label)?.children ?? [];
        visit(olds, root.children, matchSiblings(olds, root.children));
      }

      files.set(file, { roots, nextId });
      return ids;
    },
  };
};

/** Short, stable text for a piece of source. */
export const hash = (str) => {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = (Math.imul(h, 33) ^ str.charCodeAt(i)) >>> 0;
  return h.toString(36);
};

/**
 * Names a lambda in dev by everything that decides what it does: its source, what it captures, and the numbers of
 * the calls inside. An edited lambda gets a new name, so the one from before the edit is never used again.
 */
export const createLambdaKeys = (code, ids) => {
  const calls = [...ids];
  return ({ node, captures }) => {
    const inner = calls.filter(([call]) => node.start <= call.start && call.end <= node.end).map(([, id]) => id).sort((a, b) => a - b);
    const text = code.slice(node.start, node.end);
    return `${text.length}_${hash(`${text}|${captures}|${inner}`)}`;
  };
};
