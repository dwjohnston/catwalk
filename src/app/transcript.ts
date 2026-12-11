/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLmQDibPaP4R8wxnYgr
 * Supervising engineer: blacksheep-bot
 *
 *
 * Humans: add your notes here
 *
 *
 */

// Best effort: the agent's last text reply, read from a transcript file.
//
// Claude Code passes `last_assistant_message` to Stop hooks. Copilot passes only
// a transcript path, in a format it doesn't document, so this reads JSONL (or a
// JSON array) and takes the last assistant-looking record with text in it.
import type { FileSystem } from "../services/FileSystem/FileSystem.ts";

const MAX_CHARS = 20 * 1024 * 1024;
type Rec = Record<string, unknown>;

function textOf(content: unknown): string {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content
    .map((c) => (typeof c === "string" ? c : c && typeof c === "object" && (c as Rec).type !== "tool_use" ? String((c as Rec).text ?? "") : ""))
    .filter(Boolean)
    .join("\n");
}

function assistantText(rec: unknown): string {
  if (!rec || typeof rec !== "object") return "";
  const r = rec as Rec;
  const msg = (r.message ?? r.data ?? r) as Rec;
  const role = msg.role ?? r.role ?? r.type;
  if (!/^(assistant|assistant\.message|agent)$/.test(String(role ?? ""))) return "";
  return textOf(msg.content ?? r.content ?? msg.text ?? r.text).trim();
}

export async function lastAssistantText(fs: FileSystem, path: unknown): Promise<string> {
  if (typeof path !== "string" || !path) return "";
  const raw = await fs.read(path);
  if (!raw || raw.length > MAX_CHARS) return "";
  let records: unknown[];
  try {
    const parsed = JSON.parse(raw) as unknown;
    records = Array.isArray(parsed) ? parsed : ((parsed as Rec).messages as unknown[]) ?? ((parsed as Rec).events as unknown[]) ?? [parsed];
  } catch {
    records = raw.split("\n").filter((l) => l.trim()).map((l) => {
      try {
        return JSON.parse(l) as unknown;
      } catch {
        return null;
      }
    });
  }
  for (let i = records.length - 1; i >= 0; i--) {
    const t = assistantText(records[i]);
    if (t) return t;
  }
  return "";
}
