import { Masonry, Paper, Typography } from "compose-typescript/material";

const NOTES = [
  { from: "Lea", text: "The lamp works. Thank you, Ines!" },
  {
    from: "Nils",
    text: "Still no sound on the left, but I know which part it is. See you in June.",
  },
  { from: "Mara", text: "Good tea." },
  {
    from: "Jonas",
    text: "It was only a crumb. The toaster is fine, and I am embarrassed.",
  },
  { from: "Tom", text: "Who left an umbrella with nine ribs?" },
  {
    from: "Ines",
    text: "Please bring the plug as well. Without it we can only look at a thing.",
  },
];

const Notes = () => {
  Masonry(
    {
      items: NOTES,
      itemKey: (note) => note.from,
      columns: { xs: 1, sm: 2, md: 3 },
      spacing: 2,
      contentDescription: "What people wrote",
    },
    ({ from, text }) =>
      Paper({ variant: "outlined", contentPadding: 16 }, () => {
        Typography(text, { gutterBottom: true });
        Typography(from, { variant: "body2", color: "textSecondary" });
      }),
  );
};
export default Notes;
