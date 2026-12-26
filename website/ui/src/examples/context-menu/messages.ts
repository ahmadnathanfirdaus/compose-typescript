import {
  Column, Icon, Modifier, Row, contextMenuItem, key, mutableStateOf, remember,
} from "compose-typescript";
import {
  ContextMenuArea, DropdownMenuItem, IconButton, ListItem, Text,
} from "compose-typescript/ui";

interface Message { id: number; from: string; text: string }
const MESSAGES: Message[] = [
  { id: 1, from: "Ana", text: "See you at the harbor" },
  { id: 2, from: "Budi", text: "I have the tickets" },
  { id: 3, from: "Citra", text: "Running late" },
];
const CROSS = ["M7 7l10 10", "M17 7L7 17"];

const Messages = () => {
  const messages = remember(() => mutableStateOf(MESSAGES));
  const remove = (message: Message) => {
    messages.value = messages.value.filter((other) => other !== message);
  };
  ContextMenuArea<Message>(
    {
      label: "Message",
      onlyItems: true,
      menu: ({ item }) => {
        DropdownMenuItem({ onClick: () => remove(item) }, () => Text("Delete"));
      },
    },
    () => {
      Column({ as: "ul", modifier: Modifier.fillMaxWidth() }, () => {
        for (const message of messages.value)
          key(message.id, () =>
            ListItem(
              {
                supporting: message.text,
                // The same action, where everybody can see it.
                trailing: () =>
                  IconButton(
                    {
                      contentDescription: `Delete the message from ${message.from}`,
                      onClick: () => remove(message),
                    },
                    () => Icon(CROSS),
                  ),
                modifier: Modifier.fillMaxWidth().then(contextMenuItem(message)),
              },
              () => Text(message.from),
            ),
          );
        if (!messages.value.length) Row(() => Text("No messages left"));
      });
    },
  );
};
export default Messages;
