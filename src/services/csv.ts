import { isExactNumber, parseJsonExact } from '../utils/json';

const DELIMITERS = [',', ';', '\t', '|'];

function readRows(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let line = 1;
  let quoteLine = 0; // Where the open quote began, or 0
  const endCell = () => {
    row.push(cell);
    cell = '';
  };
  const endRow = () => {
    endCell();
    if (row.length > 1 || row[0]) rows.push(row); // Not an empty line
    row = [];
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '\n') line++;
    if (quoteLine) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') cell += text[++i];
      else quoteLine = 0;
    } else if (c === '"' && !cell) quoteLine = line;
    else if (c === delimiter) endCell();
    else if (c === '\n') endRow();
    else if (c !== '\r' || text[i + 1] !== '\n') cell += c;
  }
  if (quoteLine) throw new Error(`The quote that opens on line ${quoteLine} is never closed.`);
  endRow();
  return rows;
}

/** Reads CSV. Without a delimiter, takes the one that appears most in the first line. */
export function parseCsv(text: string, delimiter?: string) {
  const clean = text.replace(/^\uFEFF/, '');
  const firstLine = clean.replace(/"[^"]*"/g, '').split('\n', 1)[0];
  const count = (d: string) => firstLine.split(d).length;
  const used = delimiter ?? DELIMITERS.reduce((best, d) => (count(d) > count(best) ? d : best));
  return { rows: readRows(clean, used), delimiter: used };
}

/** 007 and +1 stay text, because as a number they would lose something. */
const readValue = (text: string): unknown =>
  /^(true|false|-?(0|[1-9]\d*)(\.\d+)?)$/.test(text) ? parseJsonExact(text) : text;

export function csvToJson(text: string, { delimiter, types = true }: { delimiter?: string; types?: boolean } = {}) {
  const { rows, delimiter: used } = parseCsv(text, delimiter);
  const width = rows.reduce((max, row) => Math.max(max, row.length), 0);
  const headers: string[] = [];
  for (let i = 0; i < width; i++) {
    const name = rows[0][i]?.trim() || `column_${i + 1}`;
    let unique = name;
    for (let n = 2; headers.includes(unique); n++) unique = `${name}_${n}`;
    headers.push(unique);
  }
  const body = rows.slice(1);
  const data = body.map((row) => Object.fromEntries(headers.map((name, i) => [name, types ? readValue(row[i] ?? '') : (row[i] ?? '')])));
  return { json: JSON.stringify(data, null, 2), headers, rows: body, delimiter: used };
}

function writeCell(value: unknown, delimiter: string): string {
  let text: string;
  if (value === null || value === undefined) return '';
  if (isExactNumber(value)) text = value.rawJSON;
  else if (typeof value === 'object') text = JSON.stringify(value);
  else text = String(value);
  return text.includes(delimiter) || /["\n\r]|^\s|\s$/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value) && !isExactNumber(value);

export function toCsv(data: unknown[], delimiter = ','): string {
  const write = (cells: unknown[]) => cells.map((cell) => writeCell(cell, delimiter)).join(delimiter);
  if (data.length > 0 && data.every(Array.isArray)) return data.map(write).join('\n');
  if (!data.some(isRecord)) return [['value'], ...data.map((item) => [item])].map(write).join('\n');
  const headers = [...new Set(data.flatMap((item) => (isRecord(item) ? Object.keys(item) : [])))];
  return [headers, ...data.map((item) => headers.map((name) => (isRecord(item) ? item[name] : '')))].map(write).join('\n');
}

/** Writes a list of objects, a list of lists, or a single object as CSV. */
export function jsonToCsv(text: string, delimiter = ','): string {
  const data = parseJsonExact(text);
  if (!Array.isArray(data) && !isRecord(data)) throw new Error('CSV needs a list, such as [{"name": "Ada"}].');
  return toCsv(Array.isArray(data) ? data : [data], delimiter);
}
