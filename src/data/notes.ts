import type { BuiltinLanguage } from "shiki";

// Every src/data/notes/<slug>.json becomes the page /notes/<slug>.
// Text fields may contain inline HTML; code lines are plain text.
export type Block =
  | { type: "lead" | "text" | "note"; text: string }
  | { type: "list" | "steps" | "traps"; items: string[] }
  | { type: "code"; lang?: BuiltinLanguage | "text"; lines: string[] } // lang defaults to bash
  | { type: "table"; head: string[]; rows: string[][] }
  | { type: "diagram"; file: string };

export interface Topic {
  id: string;
  title: string;
  blocks: Block[];
}

export interface Section extends Topic {
  heading?: string; // longer page heading, when it differs from the sidebar title
  topics: Topic[];
}

export interface Note {
  title: string;
  description: string;
  logo: string;
  accent: string;
  sections: Section[];
}

const files = import.meta.glob<Note>("./notes/*.json", { eager: true, import: "default" });
const svgs = import.meta.glob<string>("./notes/*.svg", { eager: true, query: "?raw", import: "default" });

export const getSvg = (file: string) => {
  const svg = svgs[`./notes/${file}`];
  if (!svg) throw new Error(`Notes: src/data/notes/${file} not found`);
  return svg;
};

export const notes = Object.entries(files).map(([path, note]) => {
  const ids = note.sections.flatMap((s) => [s.id, ...s.topics.map((t) => t.id)]);
  const bad = ids.find((id, i) => !id || ids.indexOf(id) !== i);
  if (bad !== undefined) throw new Error(`${path}: missing or duplicate id "${bad}"`);
  return { slug: path.slice("./notes/".length, -".json".length), note };
});
