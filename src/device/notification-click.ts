/**
 * What the service worker posts to the page when a notification is clicked, with the `id` it finds in
 * `notification.data.composeTsId`. A page that knows the id answers `true` on the port of the message.
 * The worker also has to focus the tab, because a page may not do that by itself. Kept apart, because the worker loads it too.
 */
export const NOTIFICATION_CLICK = "compose-typescript:notification-click";
