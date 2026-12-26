import qrcode from 'qrcode-generator';

export type QrLevel = 'L' | 'M' | 'Q' | 'H';

qrcode.stringToBytes = (text) => [...new TextEncoder().encode(text)];

/** Rows of dark (true) and light squares. Null when the text is too long for a QR code. */
export function qrMatrix(text: string, level: QrLevel): boolean[][] | null {
  try {
    const qr = qrcode(0, level);
    qr.addData(text);
    qr.make();
    const size = qr.getModuleCount();
    return Array.from({ length: size }, (_, y) => Array.from({ length: size }, (_, x) => qr.isDark(y, x)));
  } catch {
    return null;
  }
}

/** Scanners need an empty edge of four squares. */
const EDGE = 4;

export function qrSvg(matrix: boolean[][], color: string, background: string): string {
  const size = matrix.length + EDGE * 2;
  const path = matrix.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x + EDGE} ${y + EDGE}h1v1h-1z` : ''))).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size * 8}" height="${size * 8}" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><path fill="${background}" d="M0 0h${size}v${size}H0z"/><path fill="${color}" d="${path}"/></svg>`;
}

interface Wifi {
  name: string;
  password: string;
  security: 'WPA' | 'WEP' | 'nopass';
  hidden: boolean;
}

/** The text a phone reads to join a network. */
export function wifiText({ name, password, security, hidden }: Wifi): string {
  const escape = (text: string) => text.replace(/[\\;,":]/g, '\\$&');
  return `WIFI:T:${security};S:${escape(name)};${security === 'nopass' ? '' : `P:${escape(password)};`}${hidden ? 'H:true;' : ''};`;
}
