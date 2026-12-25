import type { Attachment, HostNode } from "../host/types.ts";
import type { Group } from "./composer.ts";

interface Active {
  current: Attachment;
  cleanup: (() => void) | void;
}

/** Starts, updates, and stops the attachments of one element. The group of the element owns them. */
export const syncAttachments = (g: Group, node: HostNode, next: Attachment[] = []): void => {
  const active: Map<string, Active> = (g.slot ??= new Map());
  if (!active.size && !next.length) return;
  g.onDispose ??= () => {
    for (const a of active.values()) a.cleanup?.();
    active.clear();
  };

  const names = new Set(next.map((a) => a.name));
  for (const [name, a] of active) {
    if (names.has(name)) continue;
    active.delete(name);
    g.root.afterCommit(() => a.cleanup?.());
  }
  for (const attachment of next) {
    const existing = active.get(attachment.name);
    if (existing && Object.is(existing.current.key, attachment.key)) {
      existing.current = attachment;
      continue;
    }
    const started: Active = { current: attachment, cleanup: undefined };
    active.set(attachment.name, started);
    g.root.afterCommit(() => {
      existing?.cleanup?.();
      // Replaced or removed before the page was ready.
      if (active.get(attachment.name) !== started) return;
      started.cleanup = attachment.setup(node as HTMLElement, () => started.current.value);
    });
  }
};
