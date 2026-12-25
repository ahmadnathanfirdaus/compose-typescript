import {
  Arrangement, Badge, BadgedBox, Icon, IconButton, Row,
} from "compose-typescript";

const BELL = ["M6 16V11a6 6 0 0 1 12 0v5l2 2H4z", "M10 21h4"];

const Badges = () => {
  Row({ horizontalArrangement: Arrangement.spacedBy(20) }, () => {
    IconButton({ contentDescription: "Notifications, 3 new" }, () =>
      BadgedBox({ badge: () => Badge({ count: 3 }) }, () => Icon(BELL)),
    );
    IconButton({ contentDescription: "Notifications, more than 99 new" }, () =>
      BadgedBox({ badge: () => Badge({ count: 250 }) }, () => Icon(BELL)),
    );
    IconButton({ contentDescription: "Notifications, something new" }, () =>
      BadgedBox({ badge: () => Badge() }, () => Icon(BELL)),
    );
  });
};
export default Badges;
