import { parseColor } from './color';

interface Gradient {
  type: 'linear' | 'radial';
  angle: number;
  from: string;
  to: string;
}

export const gradientCss = ({ type, angle, from, to }: Gradient) =>
  `background: ${type === 'linear' ? `linear-gradient(${angle}deg` : 'radial-gradient(circle'}, ${from}, ${to});`;

interface Shadow {
  x: number;
  y: number;
  blur: number;
  spread: number;
  color: string;
  /** Percent */
  opacity: number;
  inset: boolean;
}

export function shadowCss({ x, y, blur, spread, color, opacity, inset }: Shadow): string {
  const { r, g, b } = parseColor(color) ?? { r: 0, g: 0, b: 0 };
  const px = (n: number) => (n ? `${n}px` : '0');
  return `box-shadow: ${inset ? 'inset ' : ''}${[x, y, blur, spread].map(px).join(' ')} rgb(${r} ${g} ${b} / ${opacity}%);`;
}

interface Clamp {
  minSize: number;
  maxSize: number;
  minWidth: number;
  maxWidth: number;
}

/** A font size that grows with the screen. Sizes and widths in px. Null when the widths leave no room to grow. */
export function clampCss({ minSize, maxSize, minWidth, maxWidth }: Clamp): string | null {
  if (!(maxWidth > minWidth) || !(maxSize >= minSize)) return null;
  const slope = (maxSize - minSize) / (maxWidth - minWidth);
  const round = (n: number) => Number(n.toFixed(4));
  const rem = (n: number) => `${round(n / 16)}rem`; // Browsers use 16px for 1rem unless told otherwise
  return `font-size: clamp(${rem(minSize)}, ${rem(minSize - slope * minWidth)} + ${round(slope * 100)}vw, ${rem(maxSize)});`;
}
