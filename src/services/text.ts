/** "HTTPServer v2Beta" → HTTP, Server, v2, Beta */
const splitWords = (text: string): string[] =>
  text
    .replace(/['’]/g, '')
    .match(/\p{Lu}+\p{N}*(?=\p{Lu}\p{Ll})|\p{Lu}?[\p{Ll}\p{M}][\p{Ll}\p{M}\p{N}]*|\p{Lu}+\p{N}*|[\p{L}\p{M}]+|\p{N}+/gu) ?? [];

const capital = (word: string) => word[0].toUpperCase() + word.slice(1).toLowerCase();
const lower = (word: string) => word.toLowerCase();

const CASES = {
  camel: (line: string) => splitWords(line).map((word, i) => (i ? capital(word) : lower(word))).join(''),
  pascal: (line: string) => splitWords(line).map(capital).join(''),
  snake: (line: string) => splitWords(line).map(lower).join('_'),
  constant: (line: string) => splitWords(line).join('_').toUpperCase(),
  kebab: (line: string) => splitWords(line).map(lower).join('-'),
  title: (line: string) => splitWords(line).map(capital).join(' '),
  upper: (line: string) => line.toUpperCase(),
  lower,
};
export type CaseName = keyof typeof CASES;

/** Changes every line on its own, so a list of names stays a list. */
export const convertCase = (text: string, name: CaseName) => text.split('\n').map(CASES[name]).join('\n');

export interface LineOptions {
  trim?: boolean;
  removeEmpty?: boolean;
  unique?: boolean;
  ignoreCase?: boolean;
  sort?: 'none' | 'az' | 'za' | 'length' | 'reverse';
}

export function editLines(text: string, { trim, removeEmpty, unique, ignoreCase, sort = 'none' }: LineOptions): string {
  let lines = text.split(/\r?\n/);
  if (trim) lines = lines.map((line) => line.trim());
  if (removeEmpty) lines = lines.filter((line) => line.trim());
  if (unique) {
    const seen = new Set<string>();
    lines = lines.filter((line) => {
      const key = ignoreCase ? line.toLowerCase() : line;
      return !seen.has(key) && seen.add(key);
    });
  }
  // "item 2" comes before "item 10"
  const { compare } = new Intl.Collator(undefined, { numeric: true });
  if (sort === 'az') lines.sort(compare);
  if (sort === 'za') lines.sort((a, b) => compare(b, a));
  if (sort === 'length') lines.sort((a, b) => a.length - b.length);
  if (sort === 'reverse') lines.reverse();
  return lines.join('\n');
}

/** Breaks text into lines no wider than `maxWidth`. A word that is too long on its own is cut. */
export function wrapLines(text: string, maxWidth: number, measure: (text: string) => number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split('\n')) {
    let line = '';
    for (let word of paragraph.split(/\s+/).filter(Boolean)) {
      if (line && measure(`${line} ${word}`) <= maxWidth) {
        line += ` ${word}`;
        continue;
      }
      if (line) lines.push(line);
      while (measure(word) > maxWidth && word.length > 1) {
        let end = word.length - 1;
        while (end > 1 && measure(word.slice(0, end)) > maxWidth) end--;
        lines.push(word.slice(0, end));
        word = word.slice(end);
      }
      line = word;
    }
    if (line) lines.push(line);
  }
  return lines;
}
