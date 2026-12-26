import { Icon } from "compose-typescript";
import { Button, EmptyState, Text } from "compose-typescript/ui";

const INBOX = ["M4 13V5h16v8", "M4 13h5l1 3h4l1-3h5v6H4z"];

const Inbox = () => {
  EmptyState({
    icon: () => Icon(INBOX),
    title: "No messages yet",
    text: "New ones show up here as soon as somebody writes.",
    actions: () => Button({ onClick: () => {} }, () => Text("Write the first one")),
  });
};
export default Inbox;
