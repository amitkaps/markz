/** @prose
 * # Warning codes
 *
 * Every warning markz can raise, by a stable code, with its default message and the supported
 * form to write instead. The code is what editors, tests and `syntax.md` refer to, so the wording
 * can change without breaking anything that keys on it.
 *
 * Each form `syntax.md` cuts has one code, named in the Code column of its Not supported table.
 * The rest belong to a construct, like a reused heading id or a malformed metadata line, and are
 * named in that construct's section.
 *
 * Codes are names, not numbers like `MD001`. A name reads without a lookup and matches its row in
 * `syntax.md`, and editors take any string as a diagnostic's code.
 */
export const PAIRS = {
  // Not supported: metadata.
  "toml-metadata": ["TOML metadata", "a `---` metadata block"],
  // Not supported: blocks.
  "raw-html": ["raw HTML", "a ` ```=html ` raw block, or elements and attributes"],
  "setext-heading": ["setext heading underline", "`# Title`"],
  "indented-code": ["indented code block", "fenced code"],
  "tilde-fence": ["`~~~` fence", "a longer backtick fence"],
  "rule-marker": ["`___` or `* * *` rule", "`---`"],
  "trailing-heading-attributes": ["trailing heading attributes", "`{#id}` on the line above"],
  "multiline-attributes": ["multi-line attributes", "one line"],
  "colon-directive": [
    "a colon directive",
    "`{@name}` … `{/name}`, `[label]{@name /}` or `[text]{@name}`",
  ],
  "element-name": [
    "a name that is not an element",
    "a `div` or span with a class (`{@div .chart /}`, `[x]{.note}`), or a custom element (`{@chart-view /}`)",
  ],
  "lazy-line": [
    "lazy continuation line",
    "`>` on every line, or indent to the item's content column",
  ],
  // Not supported: inline.
  "reference-link": ["reference link", "inline links"],
  "caret-footnote": ["footnote", "a span, such as `[text]{.note}`"],
  "bare-url": ["bare URL", "`<https://…>` or `[text](url)`"],
  "relative-autolink": ["relative autolink", "`[About](/about)`"],
  "named-reference": [
    "named character reference",
    "the character itself (`©`, `&`), or `\\ ` for a non-breaking space",
  ],
  "trailing-spaces": ["two trailing spaces as a line break", "`\\` at end of line"],
  "underscore-strong": ["`__strong__`", "`**strong**`"],
  "star-emphasis": ["`*emphasis*`", "`_emphasis_`"],
  "triple-emphasis": ["`***both***` or `___both___`", "`_**both**_`"],
  "single-tilde": ["`~single~` strikethrough", "`~~text~~`"],
  "math-delimiter": ["math delimiters other than `$…$` in a line", "`$x$`, or a `$$` block"],
  "inline-attributes": ["attributes after inline text", "`[text]{.x}`"],
  "jsx-component": ["JSX component", "`{@name}` elements, `${…}`"],
  // A construct's own.
  "duplicate-id": ["id already used earlier", "a different id"],
  "element-close": [
    "a closing line with no open element of that name in its container",
    "close the innermost open element, at its own level",
  ],
  "element-blank-lines": [
    "an element or attribute line beside text or a table, which a formatter joins to it",
    "a blank line between them",
  ],
  "unclosed-element": ["an element with no closing line", "a `{/name}` line, or `/}` for a leaf"],
  "unclosed-block": [
    "a block with no closing line",
    "a closing fence, a `$$` line or `-->`, before its container ends",
  ],
  "expression-bracket": [
    "an expression that ends with a `(` or `[` still open, so a `}` inside it closed it early",
    "close every bracket inside `${…}`, or move the code out of the document",
  ],
  "attribute-syntax": [
    "attributes markz does not read",
    '`#id`, `.class`, `key=value` or `key="a value"`, and a bare `key`, on one line',
  ],
  "orphan-attributes": [
    "block attributes with no block after them",
    "put the `{…}` line directly above a block",
  ],
  "comment-trailing-text": [
    "text after `-->` is part of the comment",
    "end the comment on a line of its own",
  ],
  "metadata-unclosed": ["metadata block with no closing `---`", "a `---` line after the metadata"],
  "metadata-line": [
    "not a `key: value` line: nested values, `- item` lists and multi-line strings are not supported",
    "`key: value`, with a one-line value or a `[a, b]` list",
  ],
  "metadata-duplicate-key": ["duplicate metadata key; the first one wins", "each key once"],
  "metadata-value": ["a value YAML reads differently", "quote the value"],
} as const;

// Each warning is a message and what to write instead. The check is on the type, since Oxc writes
// the declarations and can't read a `satisfies` on the value.
type Pairs<T extends Record<string, readonly [message: string, instead: string]>> = T;

/** A warning's stable code, one of the keys of `WARNINGS`. */
export type WarningCode = keyof Pairs<typeof PAIRS>;

/** A warning's default message, and the supported form to write instead. */
export interface WarningText {
  readonly message: string;
  readonly instead: string;
}

/** @prose
 * # The public list
 *
 * `WARNINGS` gives every code's text without parsing anything, so a tool can say what a code asks
 * for, as `prose rules` does. The code is the promise. The text can be reworded in any release.
 *
 * It's built from the pairs and frozen, so no consumer can change the parser's messages for
 * everyone else. The pairs stay compact in the bundle, and an app that never imports the list
 * drops it.
 */
export const WARNINGS: Readonly<Record<WarningCode, WarningText>> = /* @__PURE__ */ Object.freeze(
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the entries are `PAIRS`' own, so every code is there
  Object.fromEntries(
    Object.entries(PAIRS).map(([code, [message, instead]]) => [
      code,
      Object.freeze({ message, instead }),
    ]),
  ) as Record<WarningCode, WarningText>,
);
