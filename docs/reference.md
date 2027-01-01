# Reference

Everything `@amitkaps/markz` exports: seven functions, the read-only `Document` they work on, the list of warning codes and the types of what it holds. None of them takes options. The [rules](#rules) are a second entry, for Node. What to do with them is in [Usage](usage.md), and why they are shaped this way is in [Design](design.md).

```ts
import { parse, html, walk, textContent, ids, headings, position } from "@amitkaps/markz";
```

## Functions

### `parse(source): Document`

Reads a string into a [`Document`](#document). It never throws. Syntax markz does not accept stays literal text and is listed in `doc.warnings`. A leading byte-order mark is skipped.

### `html(source | Document): string`

The HTML for a string or a parsed document. Outside a ` ```=html ` block, nothing a document says can put script on the page ([Design: Security](design.md#security)). Pass a `Document` you already parsed to avoid reading it twice.

### `walk(doc, visitor, from?): void`

Visits `from` and everything under it, depth first, in source order. `from` is the root by default. `visitor` is `{ enter?(node), exit?(node) }`, where `enter` runs before a node's children and `exit` after them. When `enter` returns `false`, that node's children are skipped, and its `exit` still runs. It doesn't recurse, so any nesting depth is safe.

### `textContent(doc, node?): string`

The text of a node as a reader sees it on the rendered page: escapes decoded, code and math as written, images left out. The node is the root by default. For the source text of a node, use `doc.source.slice(doc.start(node), doc.end(node))`.

### `ids(doc): Id[]`

Every id `html()` writes, in source order, as `{ id, node, written, label }`. Each is something a link to `#${id}` lands on: a heading, or anything with a `{#id}`. `written` says whether `{#id}` set it, rather than a heading's words. `label` is what a link to it could show: a heading's words, the text of a link, span or leaf element, or an image's alt. It can be a name and not the id. Any other block has contents, not a label, so its `label` is `null`, and `textContent(doc, node)` reads the contents. An id taken twice is listed twice, as `html()` writes it twice.

### `headings(doc): Heading[]`

The ids on headings, wherever they sit, each with its depth, as `{ id, node, written, label, depth }`, where `label` is always the heading's words. The `id` is the one `html()` writes, so `#${id}` links to it. It is a flat list: nesting it, numbering it or keeping only some depths is yours to do, which is why `html()` writes no table of contents.

### `position(source): (offset) => { line, column }`

Turns an offset, such as `warning.start` or `doc.start(node)`, into a line (from 1) and a column (from 0, in UTF-16 units). CRLF, LF and a lone CR each end a line. Build it once per source and call it for each offset.

## Document

What `parse` returns. It is read-only. A node is a number, and these methods read it.

| Member | Gives |
| --- | --- |
| `doc.source` | the string that was parsed |
| `doc.root` | the `document` node, always `0` |
| `doc.size` | the number of nodes; ids run from `0` to `size - 1`, parents first |
| `doc.warnings` | rejected syntax, in source order, as [`Warning`](#warnings)s |
| `doc.metadata` | the [metadata](syntax.md#metadata) object, or `undefined` if there is none |
| `doc.type(node)` | the node's [type](#node-types) |
| `doc.start(node)` | where it starts in the source, in UTF-16 units |
| `doc.end(node)` | where it ends, exclusive |
| `doc.parent(node)` | its parent, or `NONE` for the root |
| `doc.firstChild(node)` | its first child, or `NONE` |
| `doc.nextSibling(node)` | its next sibling, or `NONE` |
| `doc.children(node)` | its children, in order, as an iterable |
| `doc.data(node, type)` | the node's [data](#node-types); throws if the node is not that type |
| `doc.attributes(node)` | the `{…}` attributes on it, `{ items: [{ key, value, start, end }] }`, or `undefined` |

`NONE` is `-1`. Every node has exact offsets, so any node, and any warning, can be pointed to in the source. A `Document` is not constructed by hand. Only `parse` makes one.

## Node types

Every node has a type, a range and links to its parent and children. The kind says where a node can sit: `block` among blocks, `inline` inside a paragraph, heading, cell or label. The data is what `doc.data(node, type)` reads, and a type with none has nothing to read.

| Type | Kind | Data |
| --- | --- | --- |
| `document` | root |  |
| `metadata` | block | `value` (the object, with flat keys), `range` (the lines between the fences) |
| `comment` | block |  |
| `heading` | block | `depth` (1 to 6), `id`, `written` (whether `{#id}` set it) |
| `paragraph` | block |  |
| `blockquote` | block |  |
| `list` | block | `ordered`, `start`, `tight` |
| `listItem` | block | `checked`: `true` or `false` for a task item, `null` for any other |
| `code` | block | `lang`, `meta`, `value`, `body` (the range of the code) |
| `raw` | block | `format` and `value`, from a ` ```=format ` block, and `range` |
| `thematicBreak` | block |  |
| `table` | block | `align`: `"left"`, `"center"`, `"right"` or `null` for each column |
| `tableRow` | block |  |
| `tableCell` | block |  |
| `text` | inline | `value`, decoded, and the node's range covers the raw characters |
| `emphasis` | inline |  |
| `strong` | inline |  |
| `delete` | inline |  |
| `inlineCode` | inline | `value` |
| `link` | inline | `destination`, `title`, `destinationRange`, `expressions` (ranges of `${…}`), `autolink` |
| `image` | inline | `destination`, `title`, `destinationRange`, `expressions` and `alt` |
| `break` | inline |  |
| `expression` | inline | `code`, the text between the braces of `${…}`, and `range` |
| `element` | both | `kind` (`"inline"`, `"leaf"` or `"container"`) and `name`, which is `span` for a plain span |
| `math` | both | `block`, `value` (the TeX) and `range` |

`delete` is strikethrough and `break` is a hard line break. A comment carries no data, since `html()` never writes it and its text is in the source.

Each type is a construct in [Syntax](syntax.md), by the ids in the [Grammar](grammar.md). There are no `html`, `definition` or footnote nodes, since markz has no raw HTML, reference links or footnotes.

## Warnings

Each entry in `doc.warnings` is `{ code, start, end, message, instead }`: a stable `code` to match on, the source range, what was wrong, and `instead`, the form to write. Each form markz cuts has a code, in [Syntax: Not supported](syntax.md#not-supported), and the rest are named in their construct's section. `WarningCode` is their type.

`WARNINGS` holds every code's text, as `{ message, instead }`, so a tool can say what a code asks for without parsing anything. It's frozen. Each code has an id in Syntax, so `syntax.md#reference-link` links to the rule behind it. The codes are stable, and the text can be reworded in any release.

```ts
import { WARNINGS } from "@amitkaps/markz";

WARNINGS["reference-link"]; // { message: "reference link", instead: "inline links" }
```

## Types

Exported for TypeScript: `Document`, `NodeId`, `NodeType`, `NodeData`, `DataType`, `Heading`, `Visitor`, `Position`, `Warning`, `WarningCode`, `Range`, `Attribute`, `Attributes`, `Destination`, `Align`, `MetadataObject`, `MetadataValue` and `MetadataScalar`.

## Rules

`@amitkaps/markz/rules` reads, prints and composes a tool's rules, reads and prints its commands, and formats its findings, for Node. It bundles markz's own rules, so the browser bundle doesn't change. What a rule is, and how each tool writes them, is in [Usage: For agents](usage.md#for-agents).

```ts
import {
  compose,
  finding,
  markz,
  printHelp,
  printOne,
  printRules,
  readCommands,
  readRules,
  terminal,
  usage,
  write,
} from "@amitkaps/markz/rules";
```

### `readRules(source, url, within?): Rule[]`

The rules in a doc, in order, as `{ id, label, text, group, url, links }`. A rule is a list item that opens with a span holding its id, under a heading for its group, the nearest one above it. `label` is the span's text, and `text` is the rest of the item's first paragraph, as Markdown, without a leading `:`. Every link in it is resolved against `url`, the doc's address, and `links` lists them. With `within`, a heading's id, only the items under that heading and its subheadings are read, so a doc can state its commands apart from its rules. It throws when no heading has that id.

### `markz: Rules`

markz's rules, from Usage, and its codes, each `{ code, level, message, instead, url }`, with the level `warning`. A rule serves each code it links to. They're read from Usage when first asked for, not when the module loads, so a tool that only prints findings never parses them, and its bundle leaves them out.

### `readCommands(tool, source, url, within?): Commands`

A tool's commands, as `{ tool, commands, source, url }`. Each command is read as a rule is, a list item whose span shows how it's run, like ``[`markz check <files>`]{#check}: ``, and whose text says what it does. It throws on a command whose usage doesn't parse, as `usage` says.

### `printHelp(commands, name?): string | undefined`

Every command, with how it's run and what it does, under its heading, as `markz help` prints them. With `name`, the section of the doc that states that command, then its address. Its links are resolved, and a span that only gives an id prints as what it holds, so a command's span is its code. Both are Markdown, which `write` renders for a terminal. It's `undefined` when no command is `name`.

### `usage(label): Part[]`

A command's usage in parts, each `{ kind, text }`, whose texts joined are the label. The words before anything else are the `command`. A `flag` starts with `-`, a `value` you fill in is written `<…>`, and a bare word after a flag is the `literal` it takes, like `static` in `[--site static]`. Brackets, `|`, `...` and quotes are `syntax`, and runs of spaces are `space`. It throws on any other bare word, like `[dir]`, which it can't tell from a literal, and on a bracket or a quote left open.

### `write(markdown, usages?, stream?)`

Writes Markdown to `stream`, `process.stdout` by default, rendered with `terminal` where `styleText` shows colour there, or as it is. So a person sees styles, and an agent, a pipe or `NO_COLOR` gets the Markdown. `usages` are the labels to read with `usage`, a tool's commands' labels for help.

### `terminal(markdown, { columns, style, usages? }): string`

Markdown with styles in place of its marks, wrapped to `columns` with a hanging indent. A heading is bold, code is cyan, and a list item is indented. A code span that's one of `usages` shows its command bold and cyan, its flags and literals yellow, and its values italic and magenta, with its syntax unstyled. `style` writes the styles, and with one that returns the text as it is, the result is the same text without colour.

### `commands: Commands`

markz's own commands, from Usage, read when first asked for.

### `compose(...sets): Rules[]`

The sets in order, each `{ tool, rules, codes }`, a tool's after those of the packages it builds on. It throws when an id, a rule's or a code's, is in two of them, since `printOne` searches them all.

### `printRules(sets): string`

Every rule under its group's heading, each with the codes that check it, as `markz rules` prints them. With more than one set, each opens with its tool's name.

### `printOne(sets, id): string | undefined`

One rule, or one code with the rule it serves, as `markz rules <id>` prints it. It's `undefined` when no set states `id`.

### `codesOf(sets, rule): Code[]`

The codes in any set that a rule links to, in the order it links them.

### `finding(f): string`

One finding as a line, `<tool>: <level>: <file>:<line>:<col>: <code>: <message>; write <instead>; held: <reason>`. Only `tool`, `level` and `message` are required, and a part left out is dropped. The line and column count from 1, as editors do. `level` is a `Level`: an `error` always fails, a `warning` fails a check unless the rule is held, and a `note` never fails.

Exported for TypeScript: `Rule`, `Code`, `Rules`, `Commands`, `Finding`, `Level`, `Part`, `Style` and `Format`.
