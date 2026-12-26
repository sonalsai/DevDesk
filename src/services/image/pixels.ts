import type { Rgb } from '../color';

type Pixels = Uint8ClampedArray;

const distance = (a: Rgb, b: Rgb) => Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b);

/** The main colors, largest share first. `data` is red, green, blue and opacity for each pixel. */
export function extractPalette(data: Pixels, count: number): (Rgb & { share: number })[] {
  // Groups of similar colors: 16 steps of red, green and blue
  const groups = new Map<number, { r: number; g: number; b: number; size: number }>();
  let total = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    const key = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4);
    const group = groups.get(key) ?? { r: 0, g: 0, b: 0, size: 0 };
    group.r += data[i];
    group.g += data[i + 1];
    group.b += data[i + 2];
    group.size++;
    groups.set(key, group);
    total++;
  }
  const colors = [...groups.values()]
    .map(({ r, g, b, size }) => ({ r: Math.round(r / size), g: Math.round(g / size), b: Math.round(b / size), size }))
    .sort((a, b) => b.size - a.size);

  // Take the most used colors that differ enough from the ones already taken
  const chosen: (Rgb & { size: number })[] = [];
  for (const color of colors) {
    if (chosen.length === count) break;
    if (chosen.every((other) => distance(color, other) > 48)) chosen.push({ ...color, size: 0 });
  }
  for (const color of colors) {
    chosen.reduce((near, other) => (distance(color, other) < distance(color, near) ? other : near)).size += color.size;
  }
  return chosen.map(({ r, g, b, size }) => ({ r, g, b, share: size / total })).sort((a, b) => b.share - a.share);
}

/** ponytail: a fixed limit; add a slider if someone needs to see (or ignore) more. Saving as JPEG changes pixels by less. */
const SAME = 12;

/** Compares two pictures of the same size. In the output, changed pixels are red on a pale grey copy. */
export function diffPixels(a: Pixels, b: Pixels): { changed: number; output: Uint8ClampedArray<ArrayBuffer> } {
  const output = new Uint8ClampedArray(a.length);
  let changed = 0;
  for (let i = 0; i < a.length; i += 4) {
    let difference = 0;
    for (let c = 0; c < 4; c++) difference = Math.max(difference, Math.abs(a[i + c] - b[i + c]));
    if (difference > SAME) {
      changed++;
      output.set([220, 30, 30, 255], i);
    } else {
      const grey = (a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11) * (a[i + 3] / 255) + 255 - a[i + 3];
      output.set([200 + grey * 0.2, 200 + grey * 0.2, 200 + grey * 0.2, 255], i);
    }
  }
  return { changed, output };
}
