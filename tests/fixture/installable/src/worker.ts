import { installWorker } from "compose-typescript/pwa/worker";

interface Message {
  subject: string;
  room: number;
}
installWorker({
  push: {
    toNotification: (payload) => {
      const { subject, room } = payload as Message;
      return { title: subject.toUpperCase(), href: `/items/${room}`, tag: `room-${room}` };
    },
    onSubscriptionChange: (subscription) => fetch("/api/subscription", { method: "PUT", body: JSON.stringify(subscription) }),
  },
});
