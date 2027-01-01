/** @prose
 * # Rules
 *
 * `@amitkaps/markz/rules`: what a tool's users are asked to write, worded once in its docs, and
 * the codes that check it. It's a subpath for Node, so the browser bundle and its budget don't
 * change. Every tool built on markz reads its rules with it, prints them, and prints its findings
 * in one line.
 *
 * A rule is a list item that opens with a span holding its id, like ``[`emphasis-underscore`]{#…}``
 * or `[**Name.**]{#id}`, under a heading for its group. The rest of the item's first paragraph is
 * its text. It's read with `ids`, so no tool keeps a regex for its own layout. A rule serves a
 * code when it links to the code's page, so the doc holds the map, and `WARNINGS` stays as small
 * as the browser needs it ([usage](../docs/usage.md#for-agents)).
 *
 * A doc can hold more than rules, so `within` names the heading to read under, and the list items
 * outside it are left alone.
 *
 * # Commands
 *
 * A tool's commands are stated the same way, each a list item whose span shows how it's run, like
 * ``[`markz check <files>`]{#check}: ``. `readCommands` reads them, and `printHelp` lists them or
 * prints one's section of the doc, so a tool's help is its docs.
 *
 * # Composing
 *
 * A tool's rules come after those of the packages it builds on, so pagez prints markz's rules
 * with its own. `rules <id>` searches every set, so an id is unique across what composes, and
 * `compose` fails on one stated twice.
 *
 * # Loading
 *
 * Every tool imports this module to print a finding, and few runs print a rule. So markz's own
 * rules and commands are read from the doc when something first asks for them, and only once.
 * Nothing runs when the module loads, so a bundle that prints only findings leaves out the doc and
 * the parser.
 */
import { headings, ids, parse, walk, WARNINGS } from "./index";
import { usage } from "./terminal";

export { type Format, type Part, type Style, terminal, usage, write } from "./terminal";
import usageDoc from "../docs/usage.md?raw";

/** How much a finding matters. An `error` always fails, a `warning` fails `check` unless the
 *  rule is held, and a `note` never fails. */
export type Level = "error" | "warning" | "note";

/** A rule: its id, the label its span shows, its text as Markdown, its group and its address. */
export interface Rule {
  id: string;
  label: string;
  text: string;
  group: string;
  url: string;
  /** Every link in the text, resolved against the doc's address. */
  links: string[];
}

/** A code a tool gives: its level, its message, what to write instead and its address. */
export interface Code {
  code: string;
  level: Level;
  message: string;
  instead: string;
  url: string;
}

/** A tool's rules and codes. */
export interface Rules {
  tool: string;
  rules: Rule[];
  codes: Code[];
}

/** The rules in a doc, in order. Relative links are resolved against `url`, the doc's address.
 *  With `within`, a heading's id, only the items under that heading are read. */
export function readRules(source: string, url: string, within?: string): Rule[] {
  const doc = parse(source);
  const outline = headings(doc);
  const under = outline.findIndex((h) => h.id === within);
  const from = under < 0 ? 0 : doc.start(outline[under]!.node);
  const end = outline.slice(under + 1).find((h) => h.depth <= (outline[under]?.depth ?? 0));
  const to = under < 0 ? source.length : end ? doc.start(end.node) : source.length;
  if (within !== undefined && under < 0) throw new Error(`no heading \`${within}\` to read under`);
  const out: Rule[] = [];
  for (const { id, node, written, label } of ids(doc)) {
    if (doc.start(node) < from || doc.start(node) >= to) continue;
    const paragraph = doc.parent(node);
    const item = doc.parent(paragraph);
    if (
      !written ||
      doc.type(node) !== "element" ||
      doc.type(paragraph) !== "paragraph" ||
      doc.firstChild(paragraph) !== node ||
      doc.type(item) !== "listItem" ||
      doc.firstChild(item) !== paragraph
    ) {
      continue;
    }
    const links: string[] = [];
    let text = "";
    let at = doc.end(node);
    // The paragraph's source after the span, with each link's destination resolved in place.
    walk(
      doc,
      {
        enter(child) {
          if (doc.type(child) !== "link" || doc.start(child) < at) return true;
          const { destination } = doc.data(child, "link");
          const resolved = new URL(destination, url).href;
          const link = source.slice(doc.start(child), doc.end(child));
          links.push(resolved);
          text +=
            source.slice(at, doc.start(child)) + link.replace(`](${destination}`, `](${resolved}`);
          at = doc.end(child);
          return false;
        },
      },
      paragraph,
    );
    text = (text + source.slice(at, doc.end(paragraph))).replace(/^:?\s*/, "");
    const group = outline.findLast((h) => doc.start(h.node) < doc.start(item))?.label ?? "";
    out.push({ id, label: label ?? id, text, group, url: `${url}#${id}`, links });
  }
  return out;
}

/** A tool's commands, from its usage doc, with the doc they're read from. */
export interface Commands {
  tool: string;
  commands: Rule[];
  source: string;
  url: string;
}

/** A tool's commands, read as rules are, from the list items under `within` or the whole doc.
 *  Throws on a command whose usage doesn't parse, as `usage` says. */
export function readCommands(tool: string, source: string, url: string, within?: string): Commands {
  const commands = readRules(source, url, within);
  for (const command of commands) usage(command.label);
  return { tool, commands, source, url };
}

/** Every command with how it's run and what it does, under its heading, or with `name`, the
 *  section of the doc that states that command, with its links resolved and its spans as code.
 *  Both are Markdown, which `write` renders for a terminal. `undefined` when no command is `name`. */
export function printHelp(
  { tool, commands, source, url }: Commands,
  name?: string,
): string | undefined {
  if (name === undefined) {
    let out = `Usage: \`${tool} <command>\`, and \`${tool} help <command>\` says more.\n`;
    let group: string | undefined;
    for (const c of commands) {
      if (c.group !== group) out += `\n## ${(group = c.group)}\n\n`;
      out += `- \`${c.label}\`: ${c.text}\n`;
    }
    return out;
  }
  const command = commands.find((c) => c.id === name);
  if (!command) return undefined;
  const doc = parse(source);
  const at = doc.start(ids(doc).find((i) => i.id === name)!.node);
  const starts = headings(doc).map((h) => doc.start(h.node));
  const from = starts.findLast((s) => s < at) ?? 0;
  const to = starts.find((s) => s > at) ?? source.length;
  return `${resolve(source.slice(from, to).trimEnd(), url)}\n\n${command.url}\n`;
}

// Markdown with each link's and image's destination resolved against `url`, and each span that
// only gives an id, like a command's, as what it holds.
function resolve(source: string, url: string): string {
  const doc = parse(source);
  let out = "";
  let at = 0;
  walk(doc, {
    enter(node) {
      const type = doc.type(node);
      if (type === "element") {
        const items = doc.attributes(node)?.items ?? [];
        const held = [...doc.children(node)];
        if (doc.data(node, "element").kind !== "inline" || !held.length) return true;
        if (!items.length || items.some((a) => a.key !== "id")) return true;
        out += source.slice(at, doc.start(node));
        out += source.slice(doc.start(held[0]!), doc.end(held.at(-1)!));
        at = doc.end(node);
        return false;
      }
      if (type !== "link" && type !== "image") return true;
      const { destination } = doc.data(node, type);
      const written = source.slice(doc.start(node), doc.end(node));
      out += source.slice(at, doc.start(node));
      out += written.replace(`](${destination}`, `](${new URL(destination, url).href}`);
      at = doc.end(node);
      return false;
    },
  });
  return out + source.slice(at);
}

/** The sets in order, after checking that no id is stated twice across them. */
export function compose(...sets: Rules[]): Rules[] {
  const seen = new Map<string, string>();
  for (const { tool, rules, codes } of sets) {
    for (const id of [...rules.map((r) => r.id), ...codes.map((c) => c.code)]) {
      const first = seen.get(id);
      if (first) throw new Error(`${tool} states \`${id}\`, which ${first} states too`);
      seen.set(id, tool);
    }
  }
  return sets;
}

const SITE = "https://markz.amitkaps.com/docs/";

let ownRules: Rule[] | undefined;
let ownCodes: Code[] | undefined;
let ownCommands: Rule[] | undefined;

/** markz's own rules, from its usage doc, and its codes, each a warning. */
export const markz: Rules = {
  tool: "markz",
  get rules() {
    return (ownRules ??= readRules(usageDoc, `${SITE}usage.md`, "for-agents"));
  },
  get codes() {
    return (ownCodes ??= Object.entries(WARNINGS).map(([code, { message, instead }]) => ({
      code,
      level: "warning",
      message,
      instead,
      url: `${SITE}syntax.md#${code}`,
    })));
  },
};

/** markz's own commands, from its usage doc. */
export const commands: Commands = {
  tool: "markz",
  source: usageDoc,
  url: `${SITE}usage.md`,
  get commands() {
    const read = () => readCommands("markz", this.source, this.url, "on-the-command-line");
    return (ownCommands ??= read().commands);
  },
};

/** The codes in any set that a rule links to, in the order it links them. */
export function codesOf(sets: Rules[], rule: Rule): Code[] {
  const codes = sets.flatMap((s) => s.codes);
  return rule.links.flatMap((link) => codes.filter((c) => c.url === link));
}

// One rule as a list item, with the codes that check it on the line below.
function printRule(sets: Rules[], rule: Rule): string {
  const codes = codesOf(sets, rule).map((c) => `\`${c.code}\``);
  const by = codes.length ? `\n  Checked by ${list(codes)}.` : "";
  const name = rule.label === rule.id ? `\`${rule.id}\`:` : `**${rule.label}**`;
  return `- ${name} ${rule.text}${by}\n`;
}

function list(items: string[]): string {
  return items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

/** Every rule under its group's heading, each with the codes that check it. With more than one
 *  set, each set opens with its tool's name. */
export function printRules(sets: Rules[]): string {
  let out = "";
  for (const set of sets) {
    if (sets.length > 1) out += `${out ? "\n" : ""}# ${set.tool}\n`;
    let group: string | undefined;
    for (const rule of set.rules) {
      if (rule.group !== group) out += `${out ? "\n" : ""}## ${(group = rule.group)}\n\n`;
      out += printRule(sets, rule);
    }
  }
  return out;
}

/** One rule by its id, or one code with the rule it serves, from any of the sets. `undefined`
 *  when no set states the id. */
export function printOne(sets: Rules[], id: string): string | undefined {
  for (const set of sets) {
    const rule = set.rules.find((r) => r.id === id);
    if (rule) return `${printRule(sets, rule)}  ${rule.url}\n`;
    const code = set.codes.find((c) => c.code === id);
    if (code) {
      const serving = sets
        .flatMap((s) => s.rules)
        .filter((r) => r.links.includes(code.url))
        .map((r) => `\n${printRule(sets, r)}`)
        .join("");
      return `${code.code} (${code.level}): ${code.message}; write ${code.instead}\n  ${code.url}\n${serving}`;
    }
  }
  return undefined;
}

/** What a tool found, for `finding`. Each part but the tool, the level and the message is
 *  optional, and a missing one is left out of the line. */
export interface Finding {
  tool: string;
  level: Level;
  file?: string | undefined;
  /** 1-based, as editors count. */
  line?: number | undefined;
  /** 1-based, as editors count. */
  column?: number | undefined;
  code?: string | undefined;
  message: string;
  instead?: string | undefined;
  /** Why the repository holds the rule, which turns a failing warning into a passing one. */
  held?: string | undefined;
}

/** One finding as a line:
 *  `<tool>: <level>: <file>:<line>:<col>: <code>: <message>; write <instead>; held: <reason>`. */
export function finding(f: Finding): string {
  const where = f.file && [f.file, f.line, f.line && f.column].filter(Boolean).join(":");
  return [
    `${f.tool}: ${f.level}: `,
    where ? `${where}: ` : "",
    f.code ? `${f.code}: ` : "",
    f.message,
    f.instead ? `; write ${f.instead}` : "",
    f.held ? `; held: ${f.held}` : "",
  ].join("");
}
