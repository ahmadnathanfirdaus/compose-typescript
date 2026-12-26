/** How the widths of letters change with the weight of a variable font. */

const fixed = (table, at) => table.readInt32BE(at) / 65536;
const fraction = (table, at) => table.readInt16BE(at) / 16384;

/** The axes a font can be changed along. Weight is called "wght". */
export const axesOf = (fvar) => {
  if (!fvar) return [];
  const [start, count, size] = [4, 8, 10].map((at) => fvar.readUInt16BE(at));
  return Array.from({ length: count }, (_, i) => {
    const at = start + i * size;
    return { tag: fvar.toString("latin1", at, at + 4), min: fixed(fvar, at + 4), usual: fixed(fvar, at + 8), max: fixed(fvar, at + 12) };
  });
};

/** Fonts count from -1 through 0, the usual one, to 1, and may bend the way in between. */
const positionOf = (weight, axes, index, avar) => {
  const { min, usual, max } = axes[index];
  const value = Math.min(max, Math.max(min, weight));
  const position = value === usual ? 0 : value < usual ? (value - usual) / (usual - min) : (value - usual) / (max - usual);
  if (!avar) return position;
  let at = 8;
  for (let i = 0; i < index; i++) at += 2 + avar.readUInt16BE(at) * 4;
  const steps = Array.from({ length: avar.readUInt16BE(at) }, (_, i) => [fraction(avar, at + 2 + i * 4), fraction(avar, at + 4 + i * 4)]);
  const next = steps.findIndex(([from]) => from >= position);
  if (next < 1) return steps[next]?.[1] ?? position;
  const [[a, x], [b, y]] = [steps[next - 1], steps[next]];
  return x + ((position - a) / (b - a)) * (y - x);
};

/** Which row of the table belongs to a glyph. */
const rowFinder = (hvar) => {
  const at = hvar.readUInt32BE(8);
  if (!at) return (glyph) => [0, glyph];
  const isLong = hvar[at] === 1;
  const count = isLong ? hvar.readUInt32BE(at + 2) : hvar.readUInt16BE(at + 2);
  const size = ((hvar[at + 1] >> 4) & 3) + 1;
  const bits = (hvar[at + 1] & 15) + 1;
  return (glyph) => {
    const entry = hvar.readUIntBE(at + (isLong ? 6 : 4) + Math.min(glyph, count - 1) * size, size);
    return [Math.floor(entry / 2 ** bits), entry % 2 ** bits];
  };
};

/** Gives a function for how much wider a glyph is at this weight. Undefined when the font does not say. */
export const widening = ({ HVAR: hvar, avar, fvar }, weight) => {
  const axes = axesOf(fvar);
  const index = axes.findIndex(({ tag }) => tag === "wght");
  if (!hvar || index < 0) return undefined;
  const position = positionOf(weight, axes, index, avar);
  const store = hvar.readUInt32BE(4);
  const regions = store + hvar.readUInt32BE(store + 2);
  const axisCount = hvar.readUInt16BE(regions);

  /** How much of the change of a region counts here, with every other axis at its usual place. */
  const share = (region) => {
    let result = 1;
    for (let axis = 0; axis < axisCount; axis++) {
      const at = regions + 4 + (region * axisCount + axis) * 6;
      const [start, peak, end] = [0, 2, 4].map((n) => fraction(hvar, at + n));
      const here = axis === index ? position : 0;
      if (peak === 0 || here === peak) continue;
      if (here <= start || here >= end) return 0;
      result *= here < peak ? (here - start) / (peak - start) : (end - here) / (end - peak);
    }
    return result;
  };

  const rowOf = rowFinder(hvar);
  return (glyph) => {
    const [outer, inner] = rowOf(glyph);
    if (outer >= hvar.readUInt16BE(store + 6)) return 0;
    const data = store + hvar.readUInt32BE(store + 8 + outer * 4);
    const [rows, sizes, count] = [0, 2, 4].map((n) => hvar.readUInt16BE(data + n));
    if (inner >= rows) return 0;
    const [large, small] = sizes & 0x8000 ? [4, 2] : [2, 1];
    const largeCount = sizes & 0x7fff;
    let at = data + 6 + count * 2 + inner * (largeCount * large + (count - largeCount) * small);
    let change = 0;
    for (let i = 0; i < count; i++) {
      const size = i < largeCount ? large : small;
      change += hvar.readIntBE(at, size) * share(hvar.readUInt16BE(data + 6 + i * 2));
      at += size;
    }
    return change;
  };
};
