const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let i = 0; i < 8; i++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n;
});

export function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of data) crc = CRC_TABLE[(crc ^ byte) & 255] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

export function joinBytes(parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

/** Writes numbers as [value, bytes], smallest byte first, as ZIP and ICO want them. */
const pack = (...fields: [value: number, size: 1 | 2 | 4][]) =>
  Uint8Array.from(fields.flatMap(([value, size]) => Array.from({ length: size }, (_, i) => (value >>> (8 * i)) & 255)));

/** A ZIP without compression: the PNG files inside are compressed already. */
export function makeZip(files: { name: string; data: Uint8Array }[]): Uint8Array<ArrayBuffer> {
  const bodies: Uint8Array[] = [];
  const index: Uint8Array[] = [];
  let offset = 0;
  for (const { name, data } of files) {
    const path = new TextEncoder().encode(name);
    // Version, UTF-8 names, no compression, time, date (1 January 1980), checksum, sizes, name length, no extras
    const shared = [[20, 2], [0x0800, 2], [0, 2], [0, 2], [0x21, 2], [crc32(data), 4], [data.length, 4], [data.length, 4], [path.length, 2], [0, 2]] as [number, 2 | 4][];
    const body = joinBytes([pack([0x04034b50, 4], ...shared), path, data]);
    index.push(joinBytes([pack([0x02014b50, 4], [20, 2], ...shared, [0, 2], [0, 2], [0, 2], [0, 4], [offset, 4]), path]));
    bodies.push(body);
    offset += body.length;
  }
  const list = joinBytes(index);
  const end = pack([0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [list.length, 4], [offset, 4], [0, 2]);
  return joinBytes([...bodies, list, end]);
}

/** A favicon.ico that holds PNG pictures, which every browser since Internet Explorer 11 reads. */
export function makeIco(images: { size: number; png: Uint8Array }[]): Uint8Array<ArrayBuffer> {
  let offset = 6 + images.length * 16;
  const index = images.map(({ size, png }) => {
    const entry = pack([size % 256, 1], [size % 256, 1], [0, 1], [0, 1], [1, 2], [32, 2], [png.length, 4], [offset, 4]);
    offset += png.length;
    return entry;
  });
  return joinBytes([pack([0, 2], [1, 2], [images.length, 2]), ...index, ...images.map((image) => image.png)]);
}
