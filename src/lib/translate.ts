/**
 * Translation by the English text itself (issue #694).
 *
 * A catalog (`src/messages/zh.json`) maps the English a reader would see to the
 * same thing in their language. Code keeps its English where it is written and
 * passes it through `tr()` where it is drawn, so:
 *
 * - English is never looked up and never changes;
 * - text with no translation yet stays English, never a blank or a key;
 * - a sentence built from values ("Rain in about 3 hours") matches the catalog
 *   entry with a blank in it ("Rain in about {#n} hours"), so the pure modules
 *   that write such sentences need no language of their own.
 *
 * There are three kinds of blank:
 *
 * - `{#n}` is a number;
 * - `{what}` is words the catalog knows (or a time, or other text with no
 *   letters). An unknown word means the entry is not for this sentence;
 * - `{*place}` is any text, for the names of places and people. It is still
 *   translated when the catalog knows it ("Zimbabwe").
 */

export type Messages = Readonly<Record<string, string>>;

/** Translates a string; anything else (a number, an element) is returned as is. */
export type Translate = <T>(value: T) => T;

interface Pattern {
  re: RegExp;
  names: string[];
  /** Blanks that may hold text the catalog does not know. */
  free: boolean[];
  to: string;
  /** Letters outside the blanks: the entry that says the most is tried first. */
  weight: number;
}

const BLANK = /\{([#*]?)(\w+)\}/g;
const NUMBER = "[-−+]?\\d[\\d.,]*";
/** Short forms whose dot ends no sentence ("Mt. Darwin", "J. Moyo Road"). */
const SHORT_FORM = /^(?:St|Mt|Ft|Dr|[A-Z])\.$/;

/**
 * Text cut where one sentence ends and the next begins. Written without a
 * lookbehind: Safari before 16.4 cannot read one, and the whole page with it.
 */
function sentences(text: string): string[] {
  return text.replace(/([.!?])\s+/g, "$1\0").split("\0");
}

/** More than one sentence, so not a name. */
function isSentences(text: string): boolean {
  return sentences(text)
    .slice(0, -1)
    .some((part) => !SHORT_FORM.test(part.split(/\s/).pop() ?? ""));
}

/**
 * A space between a Chinese character and the Latin letter or number beside it
 * ("约 3 小时"), as Kweli writes it. Catalogs need not type it, and it is right
 * for whatever a blank turns out to hold.
 */
function spaced(text: string): string {
  return text
    .replace(/(\p{Script=Han})([A-Za-z0-9])/gu, "$1 $2")
    .replace(/([A-Za-z0-9])(\p{Script=Han})/gu, "$1 $2");
}

/** Sentences remembered per translator, so a redraw costs one map lookup. */
const MAX_REMEMBERED = 2000;

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function compile(messages: Messages): Pattern[] {
  const patterns: Pattern[] = [];
  for (const [from, to] of Object.entries(messages)) {
    const blanks = [...from.matchAll(BLANK)];
    if (blanks.length === 0) continue;
    let source = "";
    let at = 0;
    for (const blank of blanks) {
      source += escapeRe(from.slice(at, blank.index));
      source += blank[1] === "#" ? `(${NUMBER})` : "(.+?)";
      at = blank.index + blank[0].length;
    }
    source += escapeRe(from.slice(at));
    patterns.push({
      re: new RegExp(`^${source}$`, "s"),
      names: blanks.map((blank) => blank[2]),
      free: blanks.map((blank) => blank[1] === "*"),
      to,
      weight: from.replace(BLANK, "").length,
    });
  }
  return patterns.sort((a, b) => b.weight - a.weight);
}

/** The untranslated app: English in, the same English out. */
export const english: Translate = (value) => value;

/**
 * A word that means two things in English ("Sun" the day, "Sun" in the sky)
 * is in the catalog with its meaning beside it: "Sun [sky]".
 */
export function inContext(tr: Translate, text: string, meaning: string) {
  const key = `${text} [${meaning}]`;
  const found = tr(key);
  return found === key ? tr(text) : found;
}

export function createTranslator(messages: Messages): Translate {
  let patterns: Pattern[] | null = null;
  const remembered = new Map<string, string | null>();

  /** The translation, or null when the catalog has nothing for this text. */
  function lookUp(text: string): string | null {
    const known = remembered.get(text);
    if (known !== undefined) return known;
    const words = find(text);
    const found = words === null ? null : spaced(words);
    if (remembered.size >= MAX_REMEMBERED) remembered.clear();
    remembered.set(text, found);
    return found;
  }

  function find(text: string): string | null {
    if (Object.hasOwn(messages, text)) return messages[text];
    // The same words opening a sentence, or inside one ("Dry", "dry").
    const first = text[0];
    const other =
      (first === first.toUpperCase()
        ? first.toLowerCase()
        : first.toUpperCase()) + text.slice(1);
    if (Object.hasOwn(messages, other)) return messages[other];
    // A heading's capitals ("Clear Sky" for "Clear sky").
    const plain = first + text.slice(1).toLowerCase();
    if (Object.hasOwn(messages, plain)) return messages[plain];
    patterns ??= compile(messages);
    // A list ("Maize: ...; Sorghum: ...") is taken apart first, so no entry
    // reaches from one item into the next. Then sentences that need every word
    // known. Then two or more sentences, or facts joined by a dot: each on its own, and only when
    // every one is known, so no text is half in one language. A name is any
    // text, so an entry with one could swallow the sentences beside it: last.
    return (
      inParts(text.split(/;\s+/), messages["; "] ?? "; ") ??
      match(text, false) ??
      inSentences(text) ??
      inParts(text.split(/\s+·\s+/), " · ") ??
      match(text, true)
    );
  }

  function match(text: string, withNames: boolean): string | null {
    for (const { re, names, free, to } of patterns ?? []) {
      if (free.includes(true) !== withNames) continue;
      const found = re.exec(text);
      if (!found) continue;
      const caught = names.map((_, i) => {
        const words = found[i + 1];
        const known = lookUp(words);
        const asIs = free[i] ? !isSentences(words) : !/[A-Za-z]/.test(words);
        return known ?? (asIs ? words : null);
      });
      if (caught.includes(null)) continue;
      return to.replace(
        BLANK,
        (blank, _kind, name: string) => caught[names.indexOf(name)] ?? blank,
      );
    }
    return null;
  }

  function inParts(parts: string[], glue: string): string | null {
    if (parts.length < 2) return null;
    const done = parts.map((part) =>
      /\p{L}/u.test(part) ? lookUp(part) : part,
    );
    return done.includes(null) ? null : done.join(glue);
  }

  /** Chinese sets no space between sentences; the other languages do. */
  function inSentences(text: string): string | null {
    const found = inParts(sentences(text), " ");
    return found?.replace(/([。！？]) /g, "$1") ?? null;
  }

  return <T>(value: T): T => {
    if (typeof value !== "string") return value;
    const text = value.trim();
    if (!text) return value;
    const translated = lookUp(text);
    if (translated === null) return value;
    return value.replace(text, () => translated) as T;
  };
}
