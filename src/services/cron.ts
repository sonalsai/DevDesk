const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

interface FieldSpec {
  name: string;
  min: number;
  max: number;
  /** Full names; the first three letters are accepted in place of the number. */
  names?: string[];
}

const FIELDS: FieldSpec[] = [
  { name: 'minute', min: 0, max: 59 },
  { name: 'hour', min: 0, max: 23 },
  { name: 'day of month', min: 1, max: 31 },
  { name: 'month', min: 1, max: 12, names: MONTHS },
  { name: 'day of week', min: 0, max: 7, names: DAYS }, // 0 and 7 are both Sunday
];

function parseValue(text: string, field: FieldSpec): number {
  const named = field.names?.findIndex((n) => n.slice(0, 3).toLowerCase() === text.toLowerCase()) ?? -1;
  if (named >= 0) return named + field.min;
  const value = /^\d+$/.test(text) ? Number(text) : NaN;
  if (!(value >= field.min && value <= field.max)) {
    throw new Error(`"${text}" is not a valid ${field.name} (use ${field.min}-${field.max}).`);
  }
  return value;
}

function parseField(text: string, field: FieldSpec): Set<number> {
  const values = new Set<number>();
  for (const part of text.split(',')) {
    const [range, step, extra] = part.split('/');
    if (extra !== undefined || (step !== undefined && !/^[1-9]\d*$/.test(step))) {
      throw new Error(`"${part}" has an invalid step in the ${field.name} field.`);
    }
    let from = field.min;
    let to = field.max;
    if (range !== '*') {
      const [start, end, more] = range.split('-');
      if (more !== undefined) throw new Error(`"${part}" is not a valid range in the ${field.name} field.`);
      from = parseValue(start, field);
      // "5/15" means "from 5, every 15"
      to = end !== undefined ? parseValue(end, field) : step !== undefined ? field.max : from;
      if (from > to) throw new Error(`"${range}" runs backwards in the ${field.name} field.`);
    }
    for (let v = from; v <= to; v += Number(step ?? 1)) values.add(v);
  }
  if (field.name === 'day of week' && values.delete(7)) values.add(0);
  return values;
}

const SHORTCUTS: Record<string, string> = {
  '@yearly': '0 0 1 1 *',
  '@annually': '0 0 1 1 *',
  '@monthly': '0 0 1 * *',
  '@weekly': '0 0 * * 0',
  '@daily': '0 0 * * *',
  '@midnight': '0 0 * * *',
  '@hourly': '0 * * * *',
};

/** Splits an expression into its fields, after writing out a shortcut such as @daily. */
export function cronFields(expression: string): string[] {
  const text = expression.trim();
  return (SHORTCUTS[text.toLowerCase()] ?? text).split(/\s+/);
}

/** Parses a 5-field cron expression or a shortcut such as @daily. Throws an Error with a readable message when it is invalid. */
export function parseCron(expression: string) {
  const parts = cronFields(expression);
  if (parts[0].toLowerCase() === '@reboot') {
    throw new Error('@reboot runs once each time the computer starts, so it has no run times to show.');
  }
  if (parts[0].startsWith('@')) {
    throw new Error(`"${expression.trim()}" is not a shortcut cron knows. Use @hourly, @daily, @weekly, @monthly or @yearly.`);
  }
  if (parts.length !== 5) {
    throw new Error('A cron schedule has exactly 5 parts: minute, hour, day of month, month, day of week.');
  }
  const [minute, hour, dayOfMonth, month, dayOfWeek] = parts.map((part, i) => parseField(part, FIELDS[i]));
  return { parts, minute, hour, dayOfMonth, month, dayOfWeek };
}

/** The next run times in local time, soonest first. Empty when the date never occurs (e.g. 30 February). */
export function nextRuns(expression: string, count = 5, after = new Date()): Date[] {
  const cron = parseCron(expression);
  const anyDayOfMonth = cron.parts[2].startsWith('*');
  const anyDayOfWeek = cron.parts[4].startsWith('*');
  const hours = [...cron.hour].sort((a, b) => a - b);
  const minutes = [...cron.minute].sort((a, b) => a - b);
  const runs: Date[] = [];

  // 8 years + 1 day always includes a 29 February, even around years like 2100
  for (let offset = 0; offset <= 366 * 8 && runs.length < count; offset++) {
    const day = new Date(after.getFullYear(), after.getMonth(), after.getDate() + offset);
    if (!cron.month.has(day.getMonth() + 1)) continue;

    const domMatch = cron.dayOfMonth.has(day.getDate());
    const dowMatch = cron.dayOfWeek.has(day.getDay());
    // When both day fields are restricted, cron runs if EITHER matches
    if (anyDayOfMonth || anyDayOfWeek ? !(domMatch && dowMatch) : !(domMatch || dowMatch)) continue;

    for (const h of hours) {
      for (const m of minutes) {
        const run = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m);
        // A time skipped by the change to summer time does not exist that day
        if (run.getHours() !== h || run <= after) continue;
        runs.push(run);
        if (runs.length === count) return runs;
      }
    }
  }
  return runs;
}

const joinWords = (items: string[], word = 'and') =>
  items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} ${word} ${items[items.length - 1]}`;

const clockTime = (h: number, m: number) =>
  `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;

/** "1-5" → "Monday through Friday", "*\/10" → "every 10th minute" */
function describeField(text: string, field: FieldSpec): string {
  const label = (value: string) => {
    const n = parseValue(value, field);
    return field.names ? field.names[(n - field.min) % field.names.length] : String(n);
  };
  return joinWords(
    text.split(',').map((part) => {
      const [range, step] = part.split('/');
      const [start, end] = range.split('-');
      const span = range === '*' ? '' : end !== undefined ? `${label(start)} through ${label(end)}` : label(start);
      if (step === undefined) return span;
      const every = `every ${step} ${field.name === 'day of month' || field.name === 'day of week' ? 'day' : field.name}s`;
      return range === '*' ? every : `${every} from ${span}`;
    })
  );
}

/** Explains a valid cron expression in plain English. */
export function describeCron(expression: string): string {
  const { parts, minute, hour } = parseCron(expression);
  const [min, hr, dom, mon, dow] = parts;
  const isPlainList = (text: string) => /^\d+(,\d+)*$/.test(text);

  let when: string;
  if (isPlainList(min) && isPlainList(hr) && minute.size * hour.size <= 6) {
    const times = [...hour].sort((a, b) => a - b).flatMap((h) => [...minute].sort((a, b) => a - b).map((m) => clockTime(h, m)));
    when = `at ${joinWords(times)}`;
  } else {
    const isStep = min.startsWith('*/') && !min.includes(',');
    if (min === '*' || min === '*/1') when = 'every minute';
    else if (isStep) when = describeField(min, FIELDS[0]);
    else if (min === '0') when = 'on the hour';
    else when = `at minute ${describeField(min, FIELDS[0])}`;

    if (hr.startsWith('*/') && !hr.includes(',')) when += `, ${describeField(hr, FIELDS[1])}`;
    else if (hr !== '*') when += `, during hour ${describeField(hr, FIELDS[1])}`;
    else if (min !== '*' && !isStep) when += ', every hour';
  }

  const days: string[] = [];
  if (dom !== '*') days.push(dom.startsWith('*/') ? describeField(dom, FIELDS[2]) : `on day ${describeField(dom, FIELDS[2])} of the month`);
  if (dow !== '*') days.push(dow.startsWith('*/') ? `${describeField(dow, FIELDS[4])} of the week` : `on ${describeField(dow, FIELDS[4])}`);
  const bothRestricted = !dom.startsWith('*') && !dow.startsWith('*');

  let text = `Runs ${when}`;
  if (days.length > 0) text += `, ${days.join(bothRestricted ? ' or ' : ' and ')}`;
  else if (hr !== '*') text += ', every day';
  if (mon !== '*') text += mon.startsWith('*/') ? `, ${describeField(mon, FIELDS[3])}` : `, in ${describeField(mon, FIELDS[3])}`;
  return `${text}.`;
}
