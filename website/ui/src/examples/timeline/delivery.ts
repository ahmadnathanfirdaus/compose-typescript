import { Timeline } from "compose-typescript/ui";

const Delivery = () => {
  Timeline({
    label: "Delivery",
    items: [
      { title: "Ordered", time: "2 May, 09:12", dateTime: "2026-05-02T09:12" },
      { title: "Packed", time: "2 May, 16:40", dateTime: "2026-05-02T16:40" },
      { title: "On the ferry", time: "3 May, 07:00", dateTime: "2026-05-03T07:00" },
    ],
  });
};
export default Delivery;
