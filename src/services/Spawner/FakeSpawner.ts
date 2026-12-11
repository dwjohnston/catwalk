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

import type { SpawnRequest, Spawner } from "./Spawner.ts";

/** Records every spawn. Each worker gets the next pid and runs until killed or `exit`ed. */
export class FakeSpawner implements Spawner {
  readonly spawned: (SpawnRequest & { pid: number })[] = [];
  readonly running = new Set<number>();
  readonly killed: number[] = [];
  private next = 1000;

  async spawn(r: SpawnRequest) {
    const pid = ++this.next;
    this.spawned.push({ ...r, pid });
    this.running.add(pid);
    return { pid };
  }
  async alive(pid: number) {
    return this.running.has(pid);
  }
  async kill(pid: number) {
    this.killed.push(pid);
    this.running.delete(pid);
  }
  /** The worker exits on its own. */
  exit(pid: number) {
    this.running.delete(pid);
  }
}
