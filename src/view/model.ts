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

// What the view draws: a tree of nodes and their sections, with the states from
// the layout scenarios page. The layout (layout.ts) is a pure function of this.
//
// Terms, as on the scenarios page:
//   focus          the node or section the next reply goes under, or that a revision replaces
//   active branch  the path from the root to `activeEnd`: the line the user is following
//   staged         1-3 nodes or sections shown side by side "On stage", below the tree
//   stayed         a node every prompt revises in place (`:freeze`); it holds the focus
//   dead           a dead end: a muted one-line stub, everything below it hidden
//   collapsed      alive, but drawn as a one-line stub with everything below it hidden
//   hidden         not drawn, because an ancestor is dead or collapsed
//   deleted        a removed node or section, drawn as a red dashed ghost where it was
//   sections       `##` / `###` headings in a reply, numbered n1.1, n1.1.2

export type NodeStatus = "open" | "dead" | "collapsed" | "deleted" | "superseded";
export type SectionStatus = "open" | "dead" | "collapsed" | "deleted";

export type ViewSection = {
  /** Full id, e.g. "n3.2.1". */
  id: string;
  title?: string;
  /** Lines of text it stands for, drawn as bars when there is no excerpt. */
  height?: number;
  status?: SectionStatus;
  sections?: ViewSection[];
};

export type ViewNode = {
  id: string;
  /** null for a root. */
  parent: string | null;
  kind: "exchange" | "option";
  status?: NodeStatus;
  /** The user's prompt (replies) or the option's title. */
  prompt?: string;
  /** The first lines of the reply, shown in the card. */
  excerpt?: string[];
  /** Lines of text the reply stands for, drawn as bars when there is no excerpt. */
  height?: number;
  sections?: ViewSection[];
  rev?: number;
  /** The reply is still being written. */
  writing?: boolean;
  /** The whole reply as HTML, shown when the node is on stage. */
  fullHtml?: string;
};

export type ViewModel = {
  /** In display order: siblings are drawn in the order they appear here. */
  nodes: ViewNode[];
  focus: string | null;
  /** End of the active branch. Defaults to the focus. */
  activeEnd?: string | null;
  /** Where the focus was before this turn, when it moved or was lost. */
  prev?: string | null;
  stayed?: string | null;
  staged?: string[];
  /** Show the prefix buttons on each node. */
  buttons?: boolean;
};
