import { describe, expect, it } from 'vitest';
import { HTTP_STATUS_LIST } from '../src/services/api/httpStatusReference';
import { parseColor } from '../src/services/color';
import { describeCron, nextRuns, parseCron } from '../src/services/cron';
import { decodeJwt } from '../src/services/jwt';
import { timestampToDate } from '../src/utils/date';

// {"alg":"HS256"} . {"sub":"42","exp":1916239022}
const TOKEN = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiI0MiIsImV4cCI6MTkxNjIzOTAyMn0.c2ln';

describe('JWT Decoder', () => {
  it('reads a token pasted with its header name or "Bearer " in front', () => {
    for (const text of [TOKEN, `Bearer ${TOKEN}`, `  bearer   ${TOKEN}\n`, `Authorization: Bearer ${TOKEN}`]) {
      expect(decodeJwt(text)).toMatchObject({ error: null, payload: '{\n  "sub": "42",\n  "exp": 1916239022\n}' });
    }
  });

  it('still refuses text that is not a token', () => {
    expect(decodeJwt('Bearer abc')?.error).toMatch(/3 dot-separated parts/);
    expect(decodeJwt('  ')).toBeNull();
  });
});

describe('Timestamp Converter', () => {
  const iso = (text: string, unit?: 'auto' | 's' | 'ms') => timestampToDate(text, unit)?.toISOString();

  it('reads a 13-digit time as milliseconds and a 10-digit one as seconds', () => {
    expect(iso('1700000000000')).toBe('2023-11-14T22:13:20.000Z');
    expect(iso('1700000000')).toBe('2023-11-14T22:13:20.000Z');
    expect(iso('-1700000000000')).toBe('1916-02-18T01:46:40.000Z');
    expect(iso('0')).toBe('1970-01-01T00:00:00.000Z');
  });

  it('uses the unit you choose', () => {
    expect(iso('5000', 'ms')).toBe('1970-01-01T00:00:05.000Z');
    expect(iso('100000000000', 's')).toBe('5138-11-16T09:46:40.000Z');
  });

  it('gives nothing for text that is not a time', () => {
    for (const bad of ['', '  ', 'abc', '1e30']) expect(timestampToDate(bad)).toBeNull();
  });
});

describe('Color Converter', () => {
  const blue = { r: 59, g: 130, b: 246 };

  it('reads HEX with or without #, short or with opacity', () => {
    expect(parseColor('#3B82F6')).toEqual({ ...blue, a: undefined });
    expect(parseColor('3b82f6')).toEqual({ ...blue, a: undefined });
    expect(parseColor('#f00')).toEqual({ r: 255, g: 0, b: 0, a: undefined });
    expect(parseColor('#3B82F680')).toEqual({ ...blue, a: 0.5 });
  });

  it('reads rgb() in every way CSS allows', () => {
    for (const text of ['rgb(59, 130, 246)', 'RGB(59 130 246)', ' rgb( 59,130,246 ) ']) expect(parseColor(text)).toEqual({ ...blue, a: undefined });
    for (const text of ['rgba(59, 130, 246, 0.5)', 'rgb(59 130 246 / 50%)']) expect(parseColor(text)).toEqual({ ...blue, a: 0.5 });
    expect(parseColor('rgb(100%, 0%, 300)')).toEqual({ r: 255, g: 0, b: 255, a: undefined });
  });

  it('reads hsl() and hsv()', () => {
    expect(parseColor('hsl(0, 100%, 50%)')).toMatchObject({ r: 255, g: 0, b: 0 });
    expect(parseColor('hsl(120deg 100% 25% / .3)')).toEqual({ r: 0, g: 128, b: 0, a: 0.3 });
    expect(parseColor('hsla(-120, 100%, 50%, 1)')).toEqual({ r: 0, g: 0, b: 255, a: 1 });
    expect(parseColor('hsv(60, 100%, 100%)')).toMatchObject({ r: 255, g: 255, b: 0 });
  });

  it('refuses anything else', () => {
    for (const bad of ['', '#12', '#ggg', 'rgb(1, 2)', 'rgb(a, b, c)', 'hsl(1, 2, 3, 4, 5)', 'rgb(1.2.3, 4, 5)']) expect(parseColor(bad)).toBeNull();
  });
});

describe('Cron Helper', () => {
  it('reads shortcuts such as @daily', () => {
    expect(parseCron('@daily').parts.join(' ')).toBe('0 0 * * *');
    expect(describeCron(' @Daily ')).toBe(describeCron('0 0 * * *'));
    expect(nextRuns('@hourly', 1, new Date(2026, 0, 1, 10, 30))[0]).toEqual(new Date(2026, 0, 1, 11, 0));
    for (const name of ['@yearly', '@annually', '@monthly', '@weekly', '@midnight']) expect(() => parseCron(name)).not.toThrow();
  });

  it('explains the shortcuts that have no run times', () => {
    expect(() => parseCron('@reboot')).toThrow(/starts/);
    expect(() => parseCron('@sometimes')).toThrow(/@daily/);
  });
});

describe('HTTP Status Codes', () => {
  it('has the common codes, once each and in order', () => {
    const codes = HTTP_STATUS_LIST.map((s) => s.code);
    expect(codes).toEqual(expect.arrayContaining([206, 303, 406, 410, 413, 415, 418, 451, 501]));
    expect(codes).toEqual([...new Set(codes)].sort((a, b) => a - b));
    for (const s of HTTP_STATUS_LIST) expect(s.category).toBe(`${Math.floor(s.code / 100)}xx`);
  });
});
