export interface Rgb {
  r: number;
  g: number;
  b: number;
}

const clamp = (v: number, max: number) => Math.min(max, Math.max(0, v));

export function rgbToHex({ r, g, b }: Rgb): string {
  return '#' + [r, g, b].map((v) => Math.round(clamp(v, 255)).toString(16).padStart(2, '0')).join('').toUpperCase();
}

/** Hue in degrees, plus the largest and smallest channel from 0 to 1. */
function hueOf({ r, g, b }: Rgb) {
  const [red, green, blue] = [r / 255, g / 255, b / 255];
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === red) h = ((green - blue) / d + 6) % 6;
    else if (max === green) h = (blue - red) / d + 2;
    else h = (red - green) / d + 4;
  }
  return { h: Math.round(h * 60) % 360, max, min };
}

export function rgbToHsl(rgb: Rgb) {
  const { h, max, min } = hueOf(rgb);
  const l = (max + min) / 2;
  const s = max === min ? 0 : (max - min) / (1 - Math.abs(2 * l - 1));
  return { h, s: Math.round(s * 100), l: Math.round(l * 100) };
}

export function rgbToHsv(rgb: Rgb) {
  const { h, max, min } = hueOf(rgb);
  return { h, s: Math.round(max === 0 ? 0 : ((max - min) / max) * 100), v: Math.round(max * 100) };
}

/** h in degrees, s and v from 0 to 1 */
function hsvToRgb(h: number, s: number, v: number): Rgb {
  const channel = (n: number) => {
    const k = (((n + h / 60) % 6) + 6) % 6;
    return Math.round((v - v * s * clamp(Math.min(k, 4 - k), 1)) * 255);
  };
  return { r: channel(5), g: channel(3), b: channel(1) };
}

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const fromLinear = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

/** Lightness in percent, chroma, and hue in degrees. Numbers from https://bottosson.github.io/posts/oklab/ */
export function rgbToOklch({ r, g, b }: Rgb) {
  const [red, green, blue] = [r, g, b].map((c) => toLinear(c / 255));
  const long = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue);
  const medium = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue);
  const short = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue);
  const l = 0.2104542553 * long + 0.793617785 * medium - 0.0040720468 * short;
  const x = 1.9779984951 * long - 2.428592205 * medium + 0.4505937099 * short;
  const y = 0.0259040371 * long + 0.7827717662 * medium - 0.808675766 * short;
  const round = (n: number, digits: number) => Number(n.toFixed(digits));
  const c = round(Math.hypot(x, y), 3);
  return { l: round(l * 100, 1), c, h: c === 0 ? 0 : round(((Math.atan2(y, x) * 180) / Math.PI + 360) % 360, 1) };
}

/** l from 0 to 1, h in degrees. A color the screen can't show is cut off to the nearest channel values. */
function oklchToRgb(l: number, c: number, h: number): Rgb {
  const x = c * Math.cos((h * Math.PI) / 180);
  const y = c * Math.sin((h * Math.PI) / 180);
  const long = (l + 0.3963377774 * x + 0.2158037573 * y) ** 3;
  const medium = (l - 0.1055613458 * x - 0.0638541728 * y) ** 3;
  const short = (l - 0.0894841775 * x - 1.291485548 * y) ** 3;
  const channel = (n: number) => Math.round(clamp(fromLinear(clamp(n, 1)), 1) * 255);
  return {
    r: channel(4.0767416621 * long - 3.3077115913 * medium + 0.2309699292 * short),
    g: channel(-1.2684380046 * long + 2.6097574011 * medium - 0.3413193965 * short),
    b: channel(-0.0041960863 * long - 0.7034186147 * medium + 1.707614701 * short),
  };
}

const NUMBER = /^[+-]?(\d+\.?\d*|\.\d+)(%|deg)?$/i;

/** Reads HEX, rgb(), hsl(), hsv() and oklch(). `a` (0 to 1) is only set when the text says so. Null when it is not a color. */
export function parseColor(text: string): (Rgb & { a?: number }) | null {
  const hex = text.trim().match(/^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i)?.[1];
  if (hex) {
    const pairs = hex.length < 6 ? [...hex].map((c) => c + c) : hex.match(/../g)!;
    const [r, g, b, a] = pairs.map((pair) => parseInt(pair, 16));
    return { r, g, b, a: a === undefined ? undefined : Math.round((a / 255) * 100) / 100 };
  }

  const [, kind, body] = text.trim().toLowerCase().match(/^(rgb|hsl|hsv|oklch)a?\(([^()]*)\)$/) ?? [];
  const parts = body?.split(/[\s,/]+/).filter(Boolean) ?? [];
  if (parts.length < 3 || parts.length > 4 || !parts.every((part) => NUMBER.test(part))) return null;

  const [x, y, z] = parts.map(parseFloat);
  const a = parts[3] === undefined ? undefined : clamp(parseFloat(parts[3]) / (parts[3].endsWith('%') ? 100 : 1), 1);
  if (kind === 'rgb') {
    const [r, g, b] = parts.map((part) => Math.round(clamp(parseFloat(part) * (part.endsWith('%') ? 2.55 : 1), 255)));
    return { r, g, b, a };
  }
  if (kind === 'oklch') return { ...oklchToRgb(clamp(parts[0].endsWith('%') ? x / 100 : x, 1), parts[1].endsWith('%') ? y * 0.004 : y, z), a };
  const s = clamp(y / 100, 1);
  const last = clamp(z / 100, 1);
  if (kind === 'hsv') return { ...hsvToRgb(x, s, last), a };
  const v = last + s * Math.min(last, 1 - last);
  return { ...hsvToRgb(x, v === 0 ? 0 : 2 * (1 - last / v), v), a };
}

function luminance({ r, g, b }: Rgb): number {
  const [red, green, blue] = [r, g, b].map((c) => toLinear(c / 255));
  return red * 0.2126 + green * 0.7152 + blue * 0.0722;
}

/** WCAG contrast ratio, from 1 (the same) to 21 (black on white) */
export function contrastRatio(one: Rgb, two: Rgb): number {
  const [dark, light] = [luminance(one), luminance(two)].sort((a, b) => a - b);
  return (light + 0.05) / (dark + 0.05);
}
