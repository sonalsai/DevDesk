import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readBase64Image } from '../src/services/image/base64';
import { makeIco, makeZip } from '../src/services/image/files';
import { readMetadata, removeMetadata } from '../src/services/image/metadata';
import { diffPixels, extractPalette } from '../src/services/image/pixels';
import { placeholderSvg, svgSize, svgToDataUri, svgToJsx } from '../src/services/image/svg';
import { qrMatrix, qrSvg, wifiText } from '../src/services/qr';

const ascii = (text: string) => [...text].map((c) => c.charCodeAt(0));
const be = (n: number, size: number) => Array.from({ length: size }, (_, i) => (n >>> (8 * (size - 1 - i))) & 255);
const has = (bytes: Uint8Array, text: string) => Buffer.from(bytes).includes(text);

/** A TIFF block: orientation 6, camera, lens, and 48.8584 N, 2.2945 W */
function tiff(): number[] {
  const entry = (tag: number, type: number, count: number, value: number[]) => [...be(tag, 2), ...be(type, 2), ...be(count, 4), ...value];
  const data: number[] = [];
  const at = (bytes: number[]) => {
    const offset = 1000 + data.length;
    data.push(...bytes);
    return be(offset, 4);
  };
  const rational = (...pairs: number[]) => pairs.flatMap((n) => be(n, 4));
  const ifd = (entries: number[][]) => [...be(entries.length, 2), ...entries.flat(), 0, 0, 0, 0];
  const ifd0 = ifd([
    entry(0x010f, 2, 6, at(ascii('Apple\0'))),
    entry(0x0110, 2, 10, at(ascii('iPhone 17\0'))),
    entry(0x0112, 3, 1, [0, 6, 0, 0]),
    entry(0x8769, 4, 1, be(200, 4)),
    entry(0x8825, 4, 1, be(400, 4)),
  ]);
  const exif = ifd([
    entry(0x829a, 5, 1, at(rational(1, 250))),
    entry(0x829d, 5, 1, at(rational(18, 10))),
    entry(0x8827, 3, 1, [0, 64, 0, 0]),
    entry(0x9003, 2, 20, at(ascii('2026:08:14 19:42:00\0'))),
  ]);
  const gps = ifd([
    entry(1, 2, 2, [...ascii('N\0'), 0, 0]),
    entry(2, 5, 3, at(rational(48, 1, 51, 1, 3024, 100))),
    entry(3, 2, 2, [...ascii('W\0'), 0, 0]),
    entry(4, 5, 3, at(rational(2, 1, 17, 1, 402, 10))),
  ]);
  const out = new Array(1000).fill(0);
  [[0, [...ascii('MM'), 0, 42, ...be(8, 4)]], [8, ifd0], [200, exif], [400, gps]].forEach(([offset, bytes]) =>
    (bytes as number[]).forEach((b, i) => (out[(offset as number) + i] = b))
  );
  return [...out, ...data];
}

const segment = (marker: number, body: number[]) => [0xff, marker, ...be(body.length + 2, 2), ...body];
const scan = [0xff, 0xda, 0, 4, 1, 2, 0x12, 0xff, 0x00, 0x34, 0xff, 0xd0, 0x56, 0xff, 0xd9];
const jpeg = (exif = tiff()) =>
  new Uint8Array([
    0xff, 0xd8,
    ...segment(0xe0, ascii('JFIF\0')),
    ...segment(0xe1, [...ascii('Exif\0\0'), ...exif]),
    ...segment(0xe1, ascii('http://ns.adobe.com/xap/1.0/\0<x:xmpmeta>secret-xmp</x:xmpmeta>')),
    ...segment(0xe2, ascii('ICC_PROFILE\0color')),
    ...segment(0xe2, ascii('MPF\0second')),
    ...segment(0xfe, ascii('secret-comment')),
    ...segment(0xdb, [1, 2, 3]),
    ...scan,
    ...ascii('secret-after-the-end'),
  ]);

const chunk = (name: string, body: number[]) => [...be(body.length, 4), ...ascii(name), ...body, 0, 0, 0, 0];
const png = () =>
  new Uint8Array([
    137, 80, 78, 71, 13, 10, 26, 10,
    ...chunk('IHDR', new Array(13).fill(1)),
    ...chunk('tEXt', ascii('parameters\0secret-prompt')),
    ...chunk('eXIf', tiff()),
    ...chunk('IDAT', [9, 9]),
    ...chunk('IEND', []),
  ]);

const riff = (name: string, body: number[]) => [...ascii(name), ...be(body.length, 4).reverse(), ...body, ...(body.length % 2 ? [0] : [])];
const webp = () => {
  const body = [...ascii('WEBP'), ...riff('VP8X', [0x2c, 0, 0, 0, 1, 0, 0, 1, 0, 0]), ...riff('VP8 ', [7, 7, 7]), ...riff('EXIF', tiff()), ...riff('XMP ', ascii('secret-xmp'))];
  return new Uint8Array([...ascii('RIFF'), ...be(body.length, 4).reverse(), ...body]);
};

describe('Photo Info Remover', () => {
  it('reads the camera, time and place from JPEG, PNG and WebP', () => {
    for (const file of [jpeg(), png(), webp()]) {
      const info = readMetadata(file)!;
      expect(info.location!.latitude).toBeCloseTo(48.8584, 4);
      expect(info.location!.longitude).toBeCloseTo(-2.2945, 4);
      const details = Object.fromEntries(info.details.map((d) => [d.label, d.value]));
      expect(details).toMatchObject({ Location: '48.85840, -2.29450', Camera: 'Apple iPhone 17', Taken: '2026-08-14 19:42:00', Exposure: '1/250 s, f/1.8, ISO 64' });
    }
    expect(readMetadata(png())!.details.find((d) => d.label === 'parameters')!.value).toBe('secret-prompt');
  });

  it('removes all of it, but keeps the picture, its colors and which way is up', () => {
    for (const file of [jpeg(), png(), webp()]) {
      const clean = removeMetadata(file);
      for (const text of ['secret', 'Apple', 'iPhone', '2026', 'MPF']) expect(has(clean, text)).toBe(false);
      expect(readMetadata(clean)).toMatchObject({ location: null, orientation: 6, details: [] });
    }
    const clean = removeMetadata(jpeg());
    expect(has(clean, 'ICC_PROFILE')).toBe(true);
    expect([...clean.slice(-scan.length)]).toEqual(scan);
    expect(has(removeMetadata(webp()), 'VP8 ')).toBe(true);
  });

  it('leaves a clean file as it is, and survives broken ones', () => {
    const clean = removeMetadata(jpeg());
    expect(removeMetadata(clean)).toEqual(clean);
    expect(readMetadata(new Uint8Array(ascii('GIF89a')))).toBeNull();
    for (const file of [jpeg(), png(), webp()]) for (let end = 0; end < file.length; end += 37) expect(() => readMetadata(file.slice(0, end))).not.toThrow();
    expect(() => readMetadata(jpeg(tiff().map((b, i) => (i > 8 && i < 1000 ? 255 : b))))).not.toThrow();
    expect(() => removeMetadata(jpeg().slice(0, 40))).toThrow(/damaged/);
  });
});

describe('Data after the picture', () => {
  it('is listed, because phones hide a short video there', () => {
    const label = (file: Uint8Array) => readMetadata(file)!.details.find((d) => d.label === 'Data after the picture')?.value;
    const extra = new Uint8Array(3000).fill(7);
    for (const file of [jpeg(), png(), webp()]) {
      const clean = removeMetadata(file);
      expect(label(clean)).toBeUndefined();
      const longer = new Uint8Array([...clean, ...extra]);
      expect(label(longer)).toBe('2.9 KB');
      expect(removeMetadata(longer)).toEqual(clean);
    }
  });
});

describe('Image ↔ Base64', () => {
  it('reads a data URI, plain Base64, line breaks, and the CSS or HTML around it', () => {
    const text = Buffer.from(png()).toString('base64');
    for (const input of [text, `data:image/png;base64,${text}`, text.replace(/(.{60})/g, '$1\n'), `background: url("data:image/png;base64,${text}");`, text.replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')]) {
      const image = readBase64Image(input)!;
      expect(image.type).toBe('image/png');
      expect(Buffer.from(image.data).equals(Buffer.from(png()))).toBe(true);
    }
  });

  it('finds the kind of image from its first bytes, not from its label', () => {
    const type = (bytes: Uint8Array | string) => readBase64Image(Buffer.from(bytes as string).toString('base64'))?.type;
    expect(type(jpeg())).toBe('image/jpeg');
    expect(type(webp())).toBe('image/webp');
    expect(type('GIF89a....')).toBe('image/gif');
    expect(type('<?xml version="1.0"?><svg></svg>')).toBe('image/svg+xml');
    expect(readBase64Image(`data:image/jpeg;base64,${Buffer.from(png()).toString('base64')}`)!.type).toBe('image/png');
    expect(readBase64Image('data:image/svg+xml,%3Csvg%3E%3C/svg%3E')!.type).toBe('image/svg+xml');
    for (const bad of ['', 'hello', '%%%', Buffer.from('just text').toString('base64')]) expect(readBase64Image(bad)).toBeNull();
  });
});

describe('Favicon files', () => {
  it('makes a ZIP that unzip accepts', () => {
    const dir = mkdtempSync(join(tmpdir(), 'devdesk-'));
    const file = join(dir, 'a.zip');
    writeFileSync(file, makeZip([{ name: 'a.txt', data: new TextEncoder().encode('hello') }, { name: 'é.bin', data: new Uint8Array([1, 2, 3]) }]));
    expect(execFileSync('unzip', ['-t', file]).toString()).toMatch(/No errors detected/);
    expect(execFileSync('unzip', ['-p', file, 'a.txt']).toString()).toBe('hello');
  });

  it('makes an ICO that points at its pictures', () => {
    const ico = makeIco([{ size: 16, png: new Uint8Array([1, 2]) }, { size: 256, png: new Uint8Array([3, 4, 5]) }]);
    const view = new DataView(ico.buffer);
    expect([view.getUint16(2, true), view.getUint16(4, true)]).toEqual([1, 2]);
    expect([ico[6], ico[22]]).toEqual([16, 0]); // 0 means 256
    const offset = view.getUint32(22 + 12, true);
    expect([...ico.slice(offset, offset + view.getUint32(22 + 8, true))]).toEqual([3, 4, 5]);
  });
});

describe('Palette from Image', () => {
  it('finds the main colors and their share, and skips what is see-through', () => {
    const pixels = [...Array(60).fill([250, 10, 10, 255]), ...Array(10).fill([252, 12, 8, 255]), ...Array(30).fill([10, 10, 200, 255]), ...Array(50).fill([0, 255, 0, 0])];
    const palette = extractPalette(new Uint8ClampedArray(pixels.flat()), 6);
    expect(palette.map((c) => Math.round(c.share * 100))).toEqual([70, 30]);
    expect(palette[1]).toMatchObject({ r: 10, g: 10, b: 200 });
    expect(extractPalette(new Uint8ClampedArray(8), 6)).toEqual([]);
  });
});

describe('Image Compare', () => {
  it('counts and marks changed pixels, not tiny differences', () => {
    const a = new Uint8ClampedArray([0, 0, 0, 255, 100, 100, 100, 255, 5, 5, 5, 0]);
    const b = new Uint8ClampedArray([0, 0, 0, 255, 104, 100, 100, 255, 5, 5, 5, 255]);
    const result = diffPixels(a, b);
    expect(result.changed).toBe(1);
    expect(result.output[8]).toBeGreaterThan(result.output[9]);
    expect(result.output[4]).toBe(result.output[5]);
    expect(diffPixels(a, a).changed).toBe(0);
  });
});

describe('SVG Toolkit', () => {
  it('turns SVG into a React component', () => {
    const svg = `<?xml version="1.0"?><!-- made by hand --><svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 8 8" class="icon"><metadata><rdf:RDF>x</rdf:RDF></metadata><style>.a{fill:red}</style><path stroke-width="2" style="fill:none;stroke-linecap:round" data-id='1' onclick="x()" d="M0 0"/><use xlink:href="#a"/><text>{hi}</text></svg>`;
    expect(svgToJsx(svg)).toBe(`export const Icon = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8" className="icon" {...props}>
    <style>{\`.a{fill:red}\`}</style>
    <path strokeWidth="2" style={{ fill: 'none', strokeLinecap: 'round' }} data-id="1" d="M0 0" />
    <use xlinkHref="#a" />
    <text>{'{'}hi{'}'}</text>
  </svg>
);
`);
  });

  it('reads the size, and makes a data URI that works on its own', () => {
    expect(svgSize('<svg width="20px" height="10">')).toEqual({ width: 20, height: 10 });
    expect(svgSize('<svg width="100%" viewBox="0 0 64 32">')).toEqual({ width: 64, height: 32 });
    expect(svgSize('<svg>')).toEqual({ width: 300, height: 150 });
    const uri = svgToDataUri('<svg viewBox="0 0 1 1"><path fill="#f00"/></svg>');
    expect(uri).not.toMatch(/[#<>"]/);
    expect(decodeURIComponent(uri)).toBe('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><path fill="#f00"/></svg>');
  });

  it('draws a placeholder and escapes its text', () => {
    const svg = placeholderSvg({ width: 600, height: 400, background: '#ddd', color: '#333', text: 'a <b> & "c"' });
    expect(svg).toContain('width="600" height="400"');
    expect(svg).toContain('a &lt;b&gt; &amp; &quot;c&quot;');
    expect(placeholderSvg({ width: 600, height: 400, background: '#ddd', color: '#333', text: '' })).toContain('600 × 400');
  });
});

describe('QR Code Generator', () => {
  it('makes a code, also for text that is not English, and says when it is too long', () => {
    expect(qrMatrix('https://github.com', 'M')!.length).toBe(25);
    expect(qrMatrix('नमस्ते 👋', 'M')).not.toBeNull();
    expect(qrMatrix('x'.repeat(3000), 'H')).toBeNull();
    expect(qrSvg(qrMatrix('a', 'L')!, '#000', '#fff')).toMatch(/^<svg xmlns=.*viewBox="0 0 29 29"/);
  });

  it('writes Wi-Fi details the way phones read them', () => {
    expect(wifiText({ name: 'My;Net', password: 'a"b\\c:', security: 'WPA', hidden: false })).toBe('WIFI:T:WPA;S:My\\;Net;P:a\\"b\\\\c\\:;;');
    expect(wifiText({ name: 'Open', password: 'ignored', security: 'nopass', hidden: true })).toBe('WIFI:T:nopass;S:Open;H:true;;');
  });
});
