/**
 * 🤖
 * This file was created with AI
 *
 * Harness: Claude Code
 * Session Id: session_01LCLeLiAGW1Z8isZKcczUmM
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
// `transcript_path`, in a format it doesn't document, so this reads JSONL (or a
// JSON array) and takes the last assistant-looking record with text in it.
// Used for one thing: keeping a reply given only in chat (reed conversation).
import type { Fs } from "./services.ts";

const MAX_BYTES = 20 * 1024 * 1024;

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => !!v && typeof v === "object" && !Array.isArray(v);

function textOf(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content
      .map((c) => (typeof c === "string" ? c : isRec(c) && c.type !== "tool_use" ? String(c.text ?? "") : ""))
      .filter(Boolean)
      .join("\n");
  }
  return "";
}

/** The text of one record if it is an assistant message, else "". */
function assistantText(rec: unknown): string {
  if (!isRec(rec)) return "";
  // Claude Code: {type:"assistant", message:{role, content:[{type:"text",text}]}}
  const inner = rec.message ?? rec.data;
  const msg: Rec = isRec(inner) ? inner : rec;
  const role = msg.role ?? rec.role ?? rec.type;
  if (!/^(assistant|assistant\.message|agent)$/.test(String(role ?? ""))) return "";
  return textOf(msg.content ?? rec.content ?? msg.text ?? rec.text).trim();
}

export async function lastAssistantText(fs: Fs, path: unknown): Promise<string> {
  if (typeof path !== "string" || !path) return "";
  try {
    const size = await fs.size(path);
    if (size === undefined || size > MAX_BYTES) return "";
    const raw = (await fs.read(path)) ?? "";
    let records: unknown[];
    try {
      const parsed: unknown = JSON.parse(raw);
      records = Array.isArray(parsed)
        ? parsed
        : isRec(parsed)
          ? ((parsed.messages ?? parsed.events ?? [parsed]) as unknown[])
          : [];
    } catch {
      records = raw
        .split("\n")
        .filter((l) => l.trim())
        .map((l) => {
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
  } catch {
    /* best effort */
  }
  return "";
}
