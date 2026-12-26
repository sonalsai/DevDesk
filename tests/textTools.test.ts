import { describe, expect, it } from 'vitest';
import { formatMode, parseMode } from '../src/services/chmod';
import { rgbToOklch, parseColor } from '../src/services/color';
import { clampCss, gradientCss, shadowCss } from '../src/services/css';
import { csvToJson, jsonToCsv, parseCsv } from '../src/services/csv';
import { FAKE_FIELDS, fakeRows } from '../src/services/fakeData';
import { hash, hmac } from '../src/services/hash';
import { validateJson } from '../src/services/jsonSchema';
import { jsonToTypescript } from '../src/services/jsonToTypescript';
import { verifyJwt } from '../src/services/jwt';
import { subnetInfo } from '../src/services/subnet';
import { convertCase, editLines, wrapLines } from '../src/services/text';
import { buildUrl, parseUrl } from '../src/services/url';
import { uuidV7 } from '../src/services/uuid';
import { formatInZone, zonedToDate } from '../src/utils/date';

describe('CSV ↔ JSON', () => {
  it('reads quotes, line breaks in quotes, Windows lines and other separators', () => {
    expect(parseCsv('a,b\r\n"x, ""y""","1\n2"\r\n').rows).toEqual([['a', 'b'], ['x, "y"', '1\n2']]);
    expect(parseCsv('\uFEFFa;b\n1,5;2').rows).toEqual([['a', 'b'], ['1,5', '2']]);
    expect(parseCsv('a\tb\n1\t').rows).toEqual([['a', 'b'], ['1', '']]);
    expect(() => parseCsv('a,b\n"never closed,1')).toThrow(/line 2/);
  });

  it('only turns values into numbers when nothing is lost', () => {
    const { json } = csvToJson('zip,id,n,ok,empty\n007,1789012345678901234,1.5,true,');
    expect(json).toBe('[\n  {\n    "zip": "007",\n    "id": 1789012345678901234,\n    "n": 1.5,\n    "ok": true,\n    "empty": ""\n  }\n]');
    expect(csvToJson('n\n5', { types: false }).json).toContain('"n": "5"');
  });

  it('keeps every column when names repeat, are empty, or a row is longer', () => {
    expect(JSON.parse(csvToJson('a,a,\n1,2,3,4').json)).toEqual([{ a: 1, a_2: 2, column_3: 3, column_4: 4 }]);
  });

  it('writes CSV with every key, quoted where needed', () => {
    expect(jsonToCsv('[{"a":1789012345678901234,"b":"x, \\"y\\""},{"c":{"d":1},"a":null}]')).toBe('a,b,c\n1789012345678901234,"x, ""y""",\n,,"{""d"":1}"');
    expect(jsonToCsv('{"a":true}', ';')).toBe('a\ntrue');
    expect(jsonToCsv('[1,"b"]')).toBe('value\n1\nb');
    expect(jsonToCsv('[[1,2],[3,4]]')).toBe('1,2\n3,4');
    expect(() => jsonToCsv('5')).toThrow(/list/);
  });

  it('gives the same rows after going both ways', () => {
    const csv = 'name,note\nAda,"a ""b"", c"\nLin,"two\nlines"';
    expect(jsonToCsv(csvToJson(csv).json)).toBe(csv);
  });
});

describe('JSON to TypeScript', () => {
  it('names nested objects and marks what can be missing', () => {
    expect(jsonToTypescript('{"id":1,"users":[{"name":"a","age":3},{"name":null}],"first-day":"x"}')).toBe(
      `export interface Root {
  id: number;
  users: User[];
  "first-day": string;
}

export interface User {
  name: string | null;
  age?: number;
}
`
    );
  });

  it('handles lists, mixed values, empty lists and type aliases', () => {
    expect(jsonToTypescript('[1,"a"]', { rootName: 'my list' })).toBe('export type MyList = (number | string)[];\n');
    expect(jsonToTypescript('{"a":[],"b":{}}', { style: 'type' })).toBe('export type Root = {\n  a: unknown[];\n  b: Record<string, unknown>;\n};\n');
    expect(jsonToTypescript('[{"a":1}]')).toBe('export type Root = RootItem[];\n\nexport interface RootItem {\n  a: number;\n}\n');
  });

  it('uses one name for objects with the same shape, and new names for other shapes', () => {
    const same = jsonToTypescript('{"from":{"x":1},"to":{"x":2}}');
    expect(same.match(/interface/g)).toHaveLength(2);
    expect(same).toContain('to: From;');
    const other = jsonToTypescript('{"a":{"item":{"x":1}},"b":{"item":{"y":1}}}');
    expect(other).toContain('interface Item {');
    expect(other).toContain('interface Item2 {');
  });
});

describe('Case Converter', () => {
  it('splits words the way people read them', () => {
    const snake = (text: string) => convertCase(text, 'snake');
    expect(snake('userAccountSettings')).toBe('user_account_settings');
    expect(snake('HTTPServer v2Beta')).toBe('http_server_v2_beta');
    expect(snake("  Don't-stop__now ")).toBe('dont_stop_now');
    expect(snake('Über straße')).toBe('über_straße');
    expect(snake('one two\nthree four')).toBe('one_two\nthree_four');
  });

  it('writes every case', () => {
    const text = 'user account settings';
    expect(convertCase(text, 'camel')).toBe('userAccountSettings');
    expect(convertCase(text, 'pascal')).toBe('UserAccountSettings');
    expect(convertCase(text, 'constant')).toBe('USER_ACCOUNT_SETTINGS');
    expect(convertCase(text, 'kebab')).toBe('user-account-settings');
    expect(convertCase(text, 'title')).toBe('User Account Settings');
    expect(convertCase('Hi, Bob!', 'upper')).toBe('HI, BOB!');
    expect(convertCase('Hi, Bob!', 'lower')).toBe('hi, bob!');
  });
});

describe('Text Line Tools', () => {
  it('trims, removes and sorts lines', () => {
    const text = 'item 10\n item 2 \n\nItem 2\nitem 10';
    expect(editLines(text, { trim: true, removeEmpty: true, unique: true, sort: 'az' })).toBe('item 2\nItem 2\nitem 10');
    expect(editLines(text, { trim: true, removeEmpty: true, unique: true, ignoreCase: true, sort: 'za' })).toBe('item 10\nitem 2');
    expect(editLines('a\nbbb\ncc', { sort: 'length' })).toBe('a\ncc\nbbb');
    expect(editLines('a\r\nb', { sort: 'reverse' })).toBe('b\na');
    expect(editLines(text, {})).toBe(text);
  });
});

describe('Social Image Maker', () => {
  it('breaks a title into lines that fit, also when one word is too long', () => {
    const wrap = (text: string) => wrapLines(text, 10, (t) => t.length);
    expect(wrap('one two three four')).toEqual(['one two', 'three four']);
    expect(wrap('a\nb')).toEqual(['a', 'b']);
    expect(wrap('extraordinarily so')).toEqual(['extraordin', 'arily so']);
    expect(wrap('')).toEqual([]);
  });
});

describe('URL Parser', () => {
  const url = 'https://me:pw@api.example.com:8443/v1/users?page=2&sort=a%20b&page=3#top';

  it('splits a URL and builds the same one again', () => {
    const parts = parseUrl(url)!;
    expect(parts).toMatchObject({ protocol: 'https', username: 'me', password: 'pw', host: 'api.example.com', port: '8443', path: '/v1/users', hash: 'top' });
    expect(parts.query).toEqual([['page', '2'], ['sort', 'a b'], ['page', '3']]);
    expect(buildUrl(parts)).toBe(url); // Exactly as typed, also %20
    expect(buildUrl({ ...parts, search: '', query: [['q', 'a b&c']] })).toContain('/v1/users?q=a+b%26c#top');
  });

  it('adds what people leave out, and refuses what is not a URL', () => {
    expect(parseUrl('example.com/a')).toMatchObject({ protocol: 'https', host: 'example.com', path: '/a' });
    expect(parseUrl('localhost:3000/a')).toMatchObject({ protocol: 'http', host: 'localhost', port: '3000', path: '/a' });
    expect(buildUrl({ ...parseUrl('example.com')!, path: '/a b?/ü%20', hash: 'x y' })).toBe('https://example.com/a%20b%3F/%C3%BC%20#x%20y');
    expect(buildUrl({ ...parseUrl('example.com')!, query: [['', ''], ['a', '']] })).toBe('https://example.com/?a='); // A row that is still empty
    expect(buildUrl(parseUrl('mailto:a@b.co?subject=Hi')!)).toBe('mailto:a@b.co?subject=Hi');
    expect(buildUrl(parseUrl('file:///tmp/a')!)).toBe('file:///tmp/a');
    for (const bad of ['', 'https://', 'http://a b']) expect(parseUrl(bad)).toBeNull();
  });
});

describe('Fake Data Generator', () => {
  it('fills every kind of field, with addresses that belong to nobody', () => {
    const rows = fakeRows(Object.keys(FAKE_FIELDS), 200);
    expect(rows).toHaveLength(200);
    for (const row of rows) {
      for (const value of Object.values(row)) expect(value ?? '').not.toBe('');
      expect(row.email).toMatch(/^[a-z.]+\d*@example\.(com|org|net)$/);
      expect(row.phone).toMatch(/555-01\d\d$/);
      expect(row.ip).toMatch(/^(192\.0\.2|198\.51\.100|203\.0\.113)\.\d+$/);
    }
    expect(rows.map((r) => r.id)).toEqual(rows.map((_, i) => i + 1));
  });
});

describe('JSON Schema Validator', () => {
  const schema = '{"type":"object","required":["name","age"],"properties":{"name":{"type":"string"},"tags":{"type":"array","items":{"type":"string"}}},"additionalProperties":false}';

  it('lists each problem once, at the place it is', () => {
    const result = validateJson('{"name":5,"tags":["a",3],"x":1}', schema);
    expect(result.error).toBeUndefined();
    expect(result.issues!.map((i) => i.path).sort()).toEqual(['$', 'name', 'tags[1]', 'x']);
    expect(result.issues!.find((i) => i.path === 'x')!.message).toMatch(/not allowed/);
    expect(validateJson('{"name":"a","age":1}', schema.replace(',"additionalProperties":false', '')).issues).toEqual([]);
  });

  it('says which side is broken', () => {
    expect(validateJson('{', schema).error).toMatch(/^JSON:/);
    expect(validateJson('{}', '{').error).toMatch(/^Schema:/);
    expect(validateJson('{}', '5').error).toMatch(/^Schema:/);
    expect(validateJson('"a"', '{"$ref":"#/nope"}').error).toMatch(/^Schema:/);
  });
});

describe('CSS Generator', () => {
  it('writes gradients and shadows', () => {
    expect(gradientCss({ type: 'linear', angle: 90, from: '#fff', to: '#000' })).toBe('background: linear-gradient(90deg, #fff, #000);');
    expect(gradientCss({ type: 'radial', angle: 90, from: '#fff', to: '#000' })).toBe('background: radial-gradient(circle, #fff, #000);');
    expect(shadowCss({ x: 0, y: 8, blur: 24, spread: -4, color: '#17171C', opacity: 25, inset: false })).toBe('box-shadow: 0 8px 24px -4px rgb(23 23 28 / 25%);');
    expect(shadowCss({ x: 1, y: 1, blur: 0, spread: 0, color: '#000', opacity: 100, inset: true })).toBe('box-shadow: inset 1px 1px 0 0 rgb(0 0 0 / 100%);');
  });

  it('makes a size that is exact at both screen widths', () => {
    const css = clampCss({ minSize: 16, maxSize: 24, minWidth: 400, maxWidth: 1200 });
    expect(css).toBe('font-size: clamp(1rem, 0.75rem + 1vw, 1.5rem);');
    const negative = clampCss({ minSize: 10, maxSize: 50, minWidth: 400, maxWidth: 800 })!;
    expect(negative).toBe('font-size: clamp(0.625rem, -1.875rem + 10vw, 3.125rem);');
    expect(clampCss({ minSize: 16, maxSize: 24, minWidth: 800, maxWidth: 800 })).toBeNull();
  });
});

describe('Chmod Calculator', () => {
  it('reads numbers and letters', () => {
    expect(formatMode(parseMode('755')!)).toEqual({ octal: '755', letters: 'rwxr-xr-x' });
    expect(parseMode('0644')).toBe(0o644);
    expect(parseMode('rw-r--r--')).toBe(0o644);
    expect(parseMode('-rwx------')).toBe(0o700);
    expect(formatMode(0)).toEqual({ octal: '000', letters: '---------' });
    for (const bad of ['', '888', '75', 'rwx', 'wrxr-xr-x']) expect(parseMode(bad)).toBeNull();
  });
});

describe('Subnet Calculator', () => {
  it('works out the range', () => {
    expect(subnetInfo('192.168.1.130/26')).toMatchObject({
      network: '192.168.1.128', broadcast: '192.168.1.191', mask: '255.255.255.192', wildcard: '0.0.0.63',
      first: '192.168.1.129', last: '192.168.1.190', total: 64, usable: 62, prefix: 26, scope: 'Private network',
    });
    expect(subnetInfo('10.0.0.5 255.255.0.0')).toMatchObject({ network: '10.0.0.0', prefix: 16 });
    expect(subnetInfo('0.0.0.0/0')).toMatchObject({ total: 4294967296, broadcast: '255.255.255.255', mask: '0.0.0.0' });
    expect(subnetInfo('8.8.8.8')).toMatchObject({ prefix: 32, usable: 1, first: '8.8.8.8', last: '8.8.8.8', scope: 'Public' });
    expect(subnetInfo('10.0.0.0/31')).toMatchObject({ usable: 2, first: '10.0.0.0', last: '10.0.0.1' });
  });

  it('refuses what is not an IPv4 network', () => {
    for (const bad of ['', '256.1.1.1/24', '1.2.3/24', '1.2.3.4/33', '1.2.3.4 255.0.255.0', '::1/64']) expect(subnetInfo(bad)).toBeNull();
  });
});

describe('Hash Generator', () => {
  const bytes = new TextEncoder().encode('The quick brown fox jumps over the lazy dog');
  it('hashes bytes, with or without a key', async () => {
    expect(await hash('SHA-256', bytes)).toBe('d7a8fbb307d7809469ca9abcb0082e4f8d5651e46d3cdb762d02d0bf37c9e592');
    expect(await hmac('SHA-256', bytes, 'key')).toBe('f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8');
    expect(await hmac('SHA-1', bytes, 'key')).toBe('de7c9b85b8b78aa6bc8a7a36f70a90701c9db4d9');
  });
});

describe('UUID version 7', () => {
  it('starts with the time, so later ones sort later', () => {
    const id = uuidV7(0x017f22e279b0);
    expect(id).toMatch(/^017f22e2-79b0-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(uuidV7(1000) < uuidV7(1001)).toBe(true);
    expect(uuidV7()).not.toBe(uuidV7());
  });
});

describe('JWT signatures', () => {
  // The token and secret ("your-256-bit-secret") known from the introduction at jwt.io
  const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
  const b64 = (data: ArrayBuffer | Uint8Array) => Buffer.from(data as ArrayBuffer).toString('base64url');
  const sign = async (alg: string, params: object, usage: object) => {
    const pair = (await crypto.subtle.generateKey(params as EcKeyGenParams, true, ['sign', 'verify'])) as CryptoKeyPair;
    const body = `${b64(Buffer.from(JSON.stringify({ alg })))}.${b64(Buffer.from('{"a":1}'))}`;
    const signature = await crypto.subtle.sign(usage as EcdsaParams, pair.privateKey, Buffer.from(body));
    const spki = Buffer.from(await crypto.subtle.exportKey('spki', pair.publicKey)).toString('base64');
    return { token: `${body}.${b64(signature)}`, pem: `-----BEGIN PUBLIC KEY-----\n${spki}\n-----END PUBLIC KEY-----`, jwk: JSON.stringify(await crypto.subtle.exportKey('jwk', pair.publicKey)) };
  };

  it('checks a shared secret', async () => {
    expect(await verifyJwt(token, 'your-256-bit-secret')).toBe(true);
    expect(await verifyJwt(`Bearer ${token}`, 'your-256-bit-secret')).toBe(true);
    expect(await verifyJwt(token, 'wrong')).toBe(false);
    expect(await verifyJwt(token.replace('eyJzdWIi', 'eyJzdWIj'), 'your-256-bit-secret')).toBe(false);
  });

  it('checks a public key, as PEM or JWK', async () => {
    const rsa = { modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' };
    for (const signed of [
      await sign('RS256', { name: 'RSASSA-PKCS1-v1_5', ...rsa }, { name: 'RSASSA-PKCS1-v1_5' }),
      await sign('PS256', { name: 'RSA-PSS', ...rsa }, { name: 'RSA-PSS', saltLength: 32 }),
      await sign('ES256', { name: 'ECDSA', namedCurve: 'P-256' }, { name: 'ECDSA', hash: 'SHA-256' }),
    ]) {
      expect(await verifyJwt(signed.token, signed.pem)).toBe(true);
      expect(await verifyJwt(signed.token, signed.jwk)).toBe(true);
      expect(await verifyJwt(signed.token.replace(/\.[^.]+\./, '.eyJhIjoyfQ.'), signed.pem)).toBe(false);
    }
  });

  it('never accepts a public key as the shared secret, or a token without a signature', async () => {
    const { pem } = await sign('ES256', { name: 'ECDSA', namedCurve: 'P-256' }, { name: 'ECDSA', hash: 'SHA-256' });
    const body = 'eyJhbGciOiJIUzI1NiJ9.eyJhIjoxfQ';
    const forged = `${body}.${Buffer.from(await hmac('SHA-256', Buffer.from(body), pem), 'hex').toString('base64url')}`;
    await expect(verifyJwt(forged, pem)).rejects.toThrow(/public key/);
    await expect(verifyJwt('eyJhbGciOiJub25lIn0.eyJhIjoxfQ.', 'x')).rejects.toThrow(/none/);
    await expect(verifyJwt(token.replace('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9', 'eyJhbGciOiJSUzI1NiJ9'), 'not a key')).rejects.toThrow(/PEM/);
  });
});

describe('Time zones', () => {
  it('reads and writes a time in another zone, also around summer time', () => {
    expect(zonedToDate('2026-01-15T09:00', 'America/New_York')!.toISOString()).toBe('2026-01-15T14:00:00.000Z');
    expect(zonedToDate('2026-07-15T09:00', 'America/New_York')!.toISOString()).toBe('2026-07-15T13:00:00.000Z');
    expect(zonedToDate('2026-03-08T03:30', 'America/New_York')!.toISOString()).toBe('2026-03-08T07:30:00.000Z');
    expect(zonedToDate('2026-01-15T09:00', 'Asia/Kolkata')!.toISOString()).toBe('2026-01-15T03:30:00.000Z');
    expect(zonedToDate('', 'Asia/Kolkata')).toBeNull();
    expect(zonedToDate('0002-01-15T09:00', 'UTC')!.toISOString()).toBe('0002-01-15T09:00:00.000Z'); // While someone types 2026
    expect(zonedToDate('0002-01-15T09:00', 'America/New_York')!.getTime()).not.toBeNaN();
    expect(formatInZone(new Date('2026-01-15T14:00:00Z'), 'America/New_York')).toBe('2026-01-15 09:00:00 GMT-5');
  });
});

describe('OKLCH colors', () => {
  it('converts both ways', () => {
    expect(rgbToOklch({ r: 255, g: 0, b: 0 })).toEqual({ l: 62.8, c: 0.258, h: 29.2 });
    expect(rgbToOklch({ r: 255, g: 255, b: 255 })).toEqual({ l: 100, c: 0, h: 0 });
    expect(parseColor('oklch(62.8% 0.258 29.2)')).toMatchObject({ r: 255, g: 0, b: 0 });
    expect(parseColor('oklch(0.628 0.258 29.2deg / 50%)')).toMatchObject({ a: 0.5 });
    for (const rgb of [{ r: 59, g: 130, b: 246 }, { r: 12, g: 200, b: 90 }, { r: 128, g: 128, b: 128 }]) {
      const { l, c, h } = rgbToOklch(rgb);
      const back = parseColor(`oklch(${l}% ${c} ${h})`)!;
      for (const key of ['r', 'g', 'b'] as const) expect(Math.abs(back[key] - rgb[key])).toBeLessThanOrEqual(1);
    }
  });
});
