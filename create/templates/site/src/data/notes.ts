export interface Note {
  slug: string;
  title: string;
  text: string;
}

/** Replace this with files, a database, or an API. It only runs while building, so visitors never download it. */
const NOTES: Note[] = [
  { slug: "rice", title: "Buy rice", text: "Five kilos, from the shop at the corner." },
  { slug: "fern", title: "Water the fern", text: "Twice a week, and less when it rains." },
];

export const listNotes = async (): Promise<Note[]> => NOTES;

export const findNote = async (slug: string): Promise<Note | undefined> => NOTES.find((note) => note.slug === slug);
