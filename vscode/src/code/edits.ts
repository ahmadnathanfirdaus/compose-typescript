/** Replaces the text from `start` to `end`. Several of them describe one change, and none of them overlap. */
export interface Edit {
  start: number;
  end: number;
  text: string;
}
/** What a command does: the edits, and what is selected afterwards, as a place in the new text. */
export interface Change {
  edits: Edit[];
  selection?: { start: number; end: number };
  /** What people should know although it worked. */
  note?: string;
}
/** A command that does not fit here says why. */
export interface Refusal {
  problem: string;
}
export const isRefusal = (value: Change | Refusal): value is Refusal => "problem" in value;

const inOrder = (edits: Edit[]): Edit[] => edits.map((edit, i) => ({ edit, i })).sort((a, b) => a.edit.start - b.edit.start || a.i - b.i).map(({ edit }) => edit);

export const applyEdits = (code: string, edits: Edit[]): string => {
  let result = "";
  let at = 0;
  for (const { start, end, text } of inOrder(edits)) {
    if (start < at) throw new Error("Edits overlap.");
    result += code.slice(at, start) + text;
    at = end;
  }
  return result + code.slice(at);
};

/** Where a place inside the text of one edit ends up when all of them are made. */
export const placeAfter = (edits: Edit[], edit: Edit, offset: number): number =>
  inOrder(edits).slice(0, inOrder(edits).indexOf(edit)).reduce((sum, { start, end, text }) => sum + text.length - (end - start), edit.start + offset);
