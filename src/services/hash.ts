export const HASH_ALGORITHMS = ['SHA-256', 'SHA-384', 'SHA-512', 'SHA-1'];

const toHex = (buffer: ArrayBuffer) => Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');

export const hash = async (algorithm: string, data: BufferSource) => toHex(await crypto.subtle.digest(algorithm, data));

/** A hash that only someone with the same key can make (HMAC). */
export async function hmac(algorithm: string, data: BufferSource, key: string): Promise<string> {
  const secret = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: algorithm }, false, ['sign']);
  return toHex(await crypto.subtle.sign('HMAC', secret, data));
}
