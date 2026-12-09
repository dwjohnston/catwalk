/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLiJUc2spc56txWuXQs
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

// Short exclusive locks on lock files, for hooks that run at the same time (the
// main session's and every background worker's). A lock file holds the time it
// was taken; one older than STALE_MS was left by a hook that died, and is broken.
import type { Deps } from "./deps.ts";

export const STALE_MS = 5000;
const RETRY_MS = 25;
const GIVE_UP_MS = 8000;

/** Thrown when a lock stays taken for GIVE_UP_MS and isn't stale. */
export class LockBusy extends Error {}

export async function acquire(d: Deps, path: string): Promise<void> {
  let waited = 0;
  for (;;) {
    const now = d.clock.nowIso();
    if (await d.fs.createExclusive(path, now)) return;
    const taken = Date.parse((await d.fs.read(path))?.trim() ?? "");
    if (!Number.isFinite(taken) || Date.parse(now) - taken > STALE_MS) {
      await d.fs.remove(path);
      continue;
    }
    if (waited >= GIVE_UP_MS) throw new LockBusy(`${path} is busy`);
    await d.clock.sleep(RETRY_MS);
    waited += RETRY_MS;
  }
}

export const release = (d: Deps, path: string) => d.fs.remove(path);

/** Run `fn` holding the lock at `path`. */
export async function withLock<T>(d: Deps, path: string, fn: () => Promise<T>): Promise<T> {
  await acquire(d, path);
  try {
    return await fn();
  } finally {
    await release(d, path);
  }
}
