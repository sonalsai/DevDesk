/** How each kind of file starts */
const SIGNATURES: [string | RegExp, string][] = [
  ['\x89PNG', 'image/png'],
  ['\xff\xd8', 'image/jpeg'],
  ['GIF8', 'image/gif'],
  [/^RIFF[^]{4}WEBP/, 'image/webp'],
  ['BM', 'image/bmp'],
  ['\0\0\x01\0', 'image/x-icon'],
  [/^[^]{4}ftypavi[fs]/, 'image/avif'],
  [/^\s*(<\?xml[^]*?)?(<!--[^]*?-->\s*)*(<!DOCTYPE[^>]*>\s*)?<svg[\s>]/i, 'image/svg+xml'],
];

/** Reads an image from Base64, a data URI, or the CSS or HTML around one. Null when there is no image in it. */
export function readBase64Image(text: string): { type: string; data: Uint8Array<ArrayBuffer> } | null {
  const uri = /data:image\/[^,]*,[^"'()\\]*/i.exec(text)?.[0] ?? text;
  const body = uri.replace(/^data:[^,]*,/i, '').trim();
  let data: Uint8Array<ArrayBuffer>;
  try {
    if (/^data:[^,]*,/i.test(uri) && !/^data:[^,]*;base64,/i.test(uri)) {
      // An SVG that was written out instead of turned into Base64
      data = new TextEncoder().encode(decodeURIComponent(body));
    } else data = Uint8Array.from(atob(body.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
  const start = String.fromCharCode(...data.subarray(0, 2000));
  const type = SIGNATURES.find(([sign]) => (typeof sign === 'string' ? start.startsWith(sign) : sign.test(start)))?.[1];
  return type ? { type, data } : null;
}
