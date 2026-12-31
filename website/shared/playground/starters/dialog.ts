import { Column, Modifier, Row, key, mutableStateListOf, mutableStateOf, remember } from "compose-typescript";
import { AlertDialog, Button, Card, Colors, Text, Typography } from "compose-typescript/ui";

const NOTES = ["Draft of the talk", "Things to buy", "Names for the cat"];

const Notes = () => {
  const notes = remember(() => mutableStateListOf(...NOTES));
  const asking = remember(() => mutableStateOf<string | null>(null));

  Column({ horizontalAlignment: "stretch", modifier: Modifier.widthIn({ max: 420 }).css({ gap: "12px" }) }, () => {
    Text("Notes", { as: "h1", style: Typography.title });
    Text(`${notes.length} ${notes.length === 1 ? "note" : "notes"} left`, { color: Colors.muted, modifier: Modifier.semantics({ role: "status" }) });
    for (const note of notes) {
      key(note, () => Card({ horizontalAlignment: "stretch" }, () => {
        Row({ verticalAlignment: "center", modifier: Modifier.css({ gap: "12px" }) }, () => {
          Text(note, { modifier: Modifier.weight(1) });
          Button({ variant: "outlined", onClick: () => { asking.value = note; } }, () => Text("Delete"));
        });
      }));
    }
  });

  AlertDialog({
    open: asking.value !== null,
    onDismissRequest: () => { asking.value = null; },
    title: `Delete "${asking.value}"?`,
    text: "It is gone for good.",
    confirmLabel: "Delete",
    dismissLabel: "Keep",
    destructive: true,
    onConfirm: () => {
      notes.remove(asking.value ?? "");
      asking.value = null;
    },
  });
};

export default Notes;
