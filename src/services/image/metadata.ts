import { crc32, joinBytes } from './files';

export interface ImageMetadata {
  type: 'jpeg' | 'png' | 'webp';
  details: { label: string; value: string }[];
  location: { latitude: number; longitude: number } | null;
  /** 1 is upright. The others say how to turn the picture, so this is kept when the rest is removed. */
  orientation: number;
}

/** A part of the file. Extra ones hold information about the picture, not the picture. */
interface Part {
  name: string;
  start: number;
  end: number;
  body: Uint8Array;
  extra: boolean;
}

const latin = (bytes: Uint8Array) => Array.from(bytes, (b) => String.fromCharCode(b)).join('');
const readText = (bytes: Uint8Array) => new TextDecoder().decode(bytes).replace(/\0+$/, '').trim();
const startsWith = (bytes: Uint8Array, text: string) => latin(bytes.subarray(0, text.length)) === text;
const viewOf = (bytes: Uint8Array) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

function imageType(file: Uint8Array): ImageMetadata['type'] | null {
  if (file[0] === 0xff && file[1] === 0xd8) return 'jpeg';
  if (startsWith(file, '\x89PNG\r\n\x1a\n')) return 'png';
  if (startsWith(file, 'RIFF') && latin(file.subarray(8, 12)) === 'WEBP') return 'webp';
  return null;
}

function jpegParts(file: Uint8Array): Part[] {
  const parts: Part[] = [];
  let at = 2;
  while (at + 4 <= file.length) {
    if (file[at] !== 0xff) break;
    const marker = file[at + 1];
    if (marker === 0xff) {
      at++; // A filler byte
      continue;
    }
    if (marker === 0xd9) break;
    let end = at + 2 + file[at + 2] * 256 + file[at + 3];
    const body = file.subarray(at + 4, end);
    if (marker === 0xda) {
      // The picture itself runs on until the next marker; FF 00 and FF D0 to D7 are part of it
      while (end < file.length && !(file[end] === 0xff && file[end + 1] !== 0 && file[end + 1] !== 0xff && !(file[end + 1] >= 0xd0 && file[end + 1] <= 0xd7))) end++;
    }
    if (end > file.length) break;
    const isApp = marker >= 0xe0 && marker <= 0xef;
    // These say how to read the colors: JFIF, the color profile and Adobe's color mode
    const needed = marker === 0xe0 || marker === 0xee || (marker === 0xe2 && startsWith(body, 'ICC_PROFILE'));
    parts.push({ name: marker.toString(16), start: at, end, body, extra: marker === 0xfe || (isApp && !needed) });
    at = end;
  }
  if (file[at] === 0xff && file[at + 1] === 0xd9) parts.push({ name: 'd9', start: at, end: at + 2, body: file.subarray(at, at), extra: false });
  return parts;
}

const PNG_EXTRAS = new Set(['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME', 'caBX']);

function chunkParts(file: Uint8Array, type: 'png' | 'webp'): Part[] {
  const parts: Part[] = [];
  const view = viewOf(file);
  const isPng = type === 'png';
  let at = isPng ? 8 : 12;
  while (at + 8 <= file.length) {
    const size = isPng ? view.getUint32(at) : view.getUint32(at + 4, true);
    const name = latin(file.subarray(isPng ? at + 4 : at, isPng ? at + 8 : at + 4));
    const end = isPng ? at + 12 + size : at + 8 + size + (size % 2);
    if (end > file.length) break;
    parts.push({ name, start: at, end, body: file.subarray(at + 8, at + 8 + size), extra: isPng ? PNG_EXTRAS.has(name) : name === 'EXIF' || name === 'XMP ' });
    at = end;
    if (name === 'IEND') break;
  }
  return parts;
}

function partsOf(file: Uint8Array, type: ImageMetadata['type']): Part[] {
  if (type === 'jpeg') return jpegParts(file);
  // A WebP says how long it is; what comes after that is not part of it
  return chunkParts(type === 'webp' && file.length >= 12 ? file.subarray(0, viewOf(file).getUint32(4, true) + 8) : file, type);
}

/** The EXIF block of a part, or null */
function exifIn({ name, body }: Part): Uint8Array | null {
  if (name !== 'e1' && name !== 'eXIf' && name !== 'EXIF') return null;
  if (startsWith(body, 'Exif\0\0')) return body.subarray(6);
  return name === 'e1' ? null : body;
}

type Value = string | number[];
const SIZES: Record<number, number> = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8 };

/** Reads EXIF into "group:number" → value. Skips anything that points outside the block. */
function readExif(exif: Uint8Array): Map<string, Value> {
  const values = new Map<string, Value>();
  const view = viewOf(exif);
  const little = exif[0] === 0x49;
  const u16 = (at: number) => view.getUint16(at, little);
  const u32 = (at: number) => view.getUint32(at, little);

  const readGroup = (group: string, start: number) => {
    if (start + 2 > exif.length) return;
    for (let i = 0, count = u16(start); i < count; i++) {
      const at = start + 2 + i * 12;
      if (at + 12 > exif.length) return;
      const tag = u16(at);
      const type = u16(at + 2);
      const length = u32(at + 4);
      const bytes = (SIZES[type] ?? 0) * length;
      const from = bytes > 4 ? u32(at + 8) : at + 8;
      if (!bytes || from + bytes > exif.length) continue;
      if (group === 'main' && (tag === 0x8769 || tag === 0x8825)) {
        readGroup(tag === 0x8769 ? 'photo' : 'gps', u32(from));
        continue;
      }
      let value: Value;
      if (type === 2) value = readText(exif.subarray(from, from + bytes));
      else if (type === 1 || type === 6 || type === 7 || length > 64) value = [];
      else {
        value = Array.from({ length }, (_, n) => {
          const p = from + n * SIZES[type];
          if (type === 3) return u16(p);
          if (type === 4) return u32(p);
          if (type === 5) return u32(p) / u32(p + 4);
          if (type === 10) return view.getInt32(p, little) / view.getInt32(p + 4, little);
          return type === 8 ? view.getInt16(p, little) : view.getInt32(p, little);
        });
      }
      values.set(`${group}:${tag.toString(16)}`, value);
    }
  };
  if (exif.length >= 8 && (little || exif[0] === 0x4d)) readGroup('main', u32(4));
  return values;
}

/** The information hidden in a JPEG, PNG or WebP file. Null for other kinds of file. */
export function readMetadata(file: Uint8Array): ImageMetadata | null {
  const type = imageType(file);
  if (!type) return null;
  const details: ImageMetadata['details'] = [];
  const add = (label: string, value: string | false | null | undefined) => value && details.push({ label, value });
  let location: ImageMetadata['location'] = null;
  let orientation = 1;

  const parts = partsOf(file, type);
  for (const part of parts) {
    const exif = exifIn(part);
    if (exif) {
      const values = readExif(exif);
      const text = (key: string) => {
        const value = values.get(key);
        return typeof value === 'string' ? value : '';
      };
      const number = (key: string) => {
        const value = values.get(key)?.[0];
        return typeof value === 'number' && isFinite(value) ? value : undefined;
      };
      const degrees = (key: string, negative: string) => {
        const value = values.get(`gps:${key}`);
        if (!Array.isArray(value) || value.length < 3 || !value.every(isFinite)) return undefined;
        const sum = value[0] + value[1] / 60 + value[2] / 3600;
        return text(`gps:${Number(key) - 1}`) === negative ? -sum : sum;
      };

      orientation = number('main:112') ?? orientation;
      const latitude = degrees('2', 'S');
      const longitude = degrees('4', 'W');
      if (latitude !== undefined && longitude !== undefined) location = { latitude, longitude };
      const [make, model] = [text('main:10f'), text('main:110')];
      const time = number('photo:829a');
      const aperture = number('photo:829d');
      const iso = number('photo:8827');
      const focal = number('photo:920a');
      const altitude = number('gps:6');

      // First, because it matters most
      if (location) details.unshift({ label: 'Location', value: `${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}` });
      add('Altitude', altitude !== undefined && `${Math.round(altitude)} m`);
      add('Taken', (text('photo:9003') || text('main:132')).replace(/^(\d+):(\d+):/, '$1-$2-'));
      add('Camera', model.startsWith(make) ? model : `${make} ${model}`);
      add('Lens', [text('photo:a434'), focal && `${Number(focal.toFixed(1))} mm`].filter(Boolean).join(', '));
      add('Exposure', [time && (time < 1 ? `1/${Math.round(1 / time)} s` : `${time} s`), aperture && `f/${Number(aperture.toFixed(1))}`, iso && `ISO ${iso}`].filter(Boolean).join(', '));
      add('Software', text('main:131'));
      add('Description', text('main:10e'));
      add('Artist', text('main:13b'));
      add('Owner', text('photo:a430'));
      add('Copyright', text('main:8298'));
      add('Camera serial number', text('photo:a431'));
      add('Lens serial number', text('photo:a435'));
      const known = ['main:112', 'gps:1', 'gps:2', 'gps:3', 'gps:4', 'gps:5', 'gps:6', 'photo:9003', 'main:132', 'main:10f', 'main:110', 'photo:a434', 'photo:920a', 'photo:829a', 'photo:829d', 'photo:8827', 'main:131', 'main:10e', 'main:13b', 'photo:a430', 'main:8298', 'photo:a431', 'photo:a435'];
      const others = [...values.keys()].filter((key) => !known.includes(key)).length;
      add('Other camera data', others > 0 && `${others} ${others === 1 ? 'value' : 'values'}`);
    } else if (part.extra) {
      const { name, body } = part;
      const size = `${(body.length / 1024).toFixed(1)} KB`;
      if (name === 'fe') add('Comment', readText(body));
      else if (name === 'tEXt') {
        const split = body.indexOf(0);
        add(latin(body.subarray(0, split)), latin(body.subarray(split + 1)));
      } else if (name === 'iTXt' || name === 'zTXt') add(latin(body.subarray(0, body.indexOf(0))), size);
      else if (name === 'tIME') add('Last changed', body.length >= 4 && `${viewOf(body).getUint16(0)}-${String(body[2]).padStart(2, '0')}-${String(body[3]).padStart(2, '0')}`);
      else if (name === 'XMP ' || startsWith(body, 'http://ns.adobe.com/xap/')) add('Editing data (XMP)', size);
      else if (startsWith(body, 'Photoshop')) add('Photoshop data', size);
      else if (startsWith(body, 'MPF')) add('List of extra pictures', size);
      else add('Other data', size);
    }
  }
  // Some phones put a short video here
  const last = parts.at(-1);
  const isWhole = type === 'webp' || last?.name === 'd9' || last?.name === 'IEND';
  if (last && isWhole && file.length > last.end) add('Data after the picture', `${((file.length - last.end) / 1024).toFixed(1)} KB`);
  return { type, details, location, orientation };
}

/** An EXIF block that only says which way is up */
const orientationExif = (orientation: number) =>
  Uint8Array.from([0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, orientation, 0, 0, 0, 0, 0, 0]);

const bigEndian = (n: number) => Uint8Array.from([n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]);
const littleEndian = (n: number) => bigEndian(n).reverse();
const letters = (text: string) => Uint8Array.from(text, (c) => c.charCodeAt(0));

/** Leaves out everything but the picture, its colors and which way is up. The picture is not compressed again. */
export function removeMetadata(file: Uint8Array): Uint8Array<ArrayBuffer> {
  const info = readMetadata(file);
  if (!info) throw new Error('Only JPEG, PNG and WebP files can be cleaned.');
  const { type } = info;
  const parts = partsOf(file, type);
  const isWhole = { jpeg: parts.at(-1)?.name === 'd9', png: parts.at(-1)?.name === 'IEND', webp: parts.some((p) => p.name.startsWith('VP8') || p.name === 'ANMF') }[type];
  if (!isWhole) throw new Error('This file is damaged: its end is missing.');

  const kept = parts.filter((part) => !part.extra).map((part) => file.slice(part.start, part.end));
  const exif = info.orientation >= 2 && info.orientation <= 8 ? orientationExif(info.orientation) : null;

  if (type === 'jpeg') {
    const block = exif ? [Uint8Array.from([0xff, 0xe1, 0, exif.length + 8]), letters('Exif\0\0'), exif] : [];
    // JFIF has to stay the first part
    const first = parts[0].name === 'e0' ? kept.splice(0, 1) : [];
    return joinBytes([file.slice(0, 2), ...first, ...block, ...kept]);
  }
  if (type === 'png') {
    if (exif) {
      const body = joinBytes([letters('eXIf'), exif]);
      kept.splice(1, 0, joinBytes([bigEndian(exif.length), body, bigEndian(crc32(body))]));
    }
    return joinBytes([file.slice(0, 8), ...kept]);
  }
  const header = kept.find((part) => startsWith(part, 'VP8X'));
  if (header) {
    header[8] &= ~0x0c; // No EXIF, no XMP
    if (exif) {
      header[8] |= 0x08;
      kept.push(joinBytes([letters('EXIF'), littleEndian(exif.length), exif]));
    }
  }
  const body = joinBytes([letters('WEBP'), ...kept]);
  return joinBytes([letters('RIFF'), littleEndian(body.length), body]);
}
