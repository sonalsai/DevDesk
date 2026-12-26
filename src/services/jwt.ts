import { formatJson } from '../utils/json';

const toBytes = (base64: string) => Uint8Array.from(atob(base64.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const base64UrlDecode = (text: string) => new TextDecoder().decode(toBytes(text));

// People paste the whole header, so "Authorization: Bearer " may come first
const cleanToken = (text: string) => text.trim().replace(/^(authorization:\s*)?bearer\s+/i, '');

/** Reads a token without checking its signature. Null when there is no text. */
export function decodeJwt(text: string) {
  const token = cleanToken(text);
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) {
    return { error: 'Invalid JWT structure: Token must contain exactly 3 dot-separated parts (Header.Payload.Signature)' };
  }

  try {
    const header = base64UrlDecode(parts[0]);
    const payload = base64UrlDecode(parts[1]);
    const { exp, iat } = JSON.parse(payload);
    const expDate = typeof exp === 'number' ? new Date(exp * 1000) : null;
    return {
      header: formatJson(header),
      payload: formatJson(payload),
      signature: parts[2],
      isExpired: expDate && expDate.getTime() < Date.now(),
      expDate,
      iatDate: iat ? new Date(iat * 1000) : null,
      error: null,
    };
  } catch (err) {
    return { error: `Failed to decode JWT: ${(err as Error).message}` };
  }
}

/**
 * Checks the signature with a shared secret (HS…) or a public key as PEM or JWK (RS…, PS…, ES…).
 * Throws with a readable message when the key or algorithm can't be used.
 */
export async function verifyJwt(text: string, key: string): Promise<boolean> {
  const token = cleanToken(text);
  const [header, payload, signature] = token.split('.');
  const { alg } = JSON.parse(base64UrlDecode(header));
  const [, family, bits] = /^(HS|RS|PS|ES)(256|384|512)$/.exec(alg) ?? [];
  if (!family) throw new Error(`This token uses the algorithm "${alg}", which can't be checked here.`);

  const hash = `SHA-${bits}`;
  const pem = key.trim().match(/^-----BEGIN PUBLIC KEY-----([^-]+)-----END PUBLIC KEY-----$/)?.[1];
  const jwk = /^\{[^]*"kty"[^]*\}$/.test(key.trim()) ? (JSON.parse(key) as JsonWebKey) : null;
  const verify = (params: AlgorithmIdentifier | RsaPssParams | EcdsaParams, cryptoKey: CryptoKey) =>
    crypto.subtle.verify(params, cryptoKey, toBytes(signature), new TextEncoder().encode(`${header}.${payload}`));

  if (family === 'HS') {
    // Otherwise anyone who knows the public key could sign a token that looks valid here
    if (key.includes('-----BEGIN') || (jwk && jwk.kty !== 'oct')) throw new Error(`${alg} uses a shared secret, but this is a public key.`);
    const algorithm = { name: 'HMAC', hash };
    const usages: KeyUsage[] = ['verify'];
    return verify(
      algorithm,
      jwk
        ? await crypto.subtle.importKey('jwk', { ...jwk, key_ops: undefined, use: undefined }, algorithm, false, usages)
        : await crypto.subtle.importKey('raw', new TextEncoder().encode(key), algorithm, false, usages)
    );
  }

  if (!pem && !jwk) throw new Error(`${alg} needs the public key, as PEM ("-----BEGIN PUBLIC KEY-----") or as JWK.`);
  const algorithm = {
    RS: { name: 'RSASSA-PKCS1-v1_5', hash },
    PS: { name: 'RSA-PSS', hash, saltLength: Number(bits) / 8 },
    ES: { name: 'ECDSA', hash, namedCurve: { 256: 'P-256', 384: 'P-384', 512: 'P-521' }[Number(bits)]! },
  }[family as 'RS' | 'PS' | 'ES'];
  try {
    return await verify(
      algorithm,
      jwk
        ? await crypto.subtle.importKey('jwk', { ...jwk, key_ops: undefined, use: undefined }, algorithm, false, ['verify'])
        : await crypto.subtle.importKey('spki', toBytes(pem!.replace(/\s/g, '')), algorithm, false, ['verify'])
    );
  } catch {
    throw new Error(`This key can't be used for ${alg}. Check that it is the whole key, and of the right kind.`);
  }
}
