const toNumber = (address: string): number | null => {
  const parts = address.split('.');
  if (parts.length !== 4 || !parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) < 256)) return null;
  return parts.reduce((sum, part) => sum * 256 + Number(part), 0);
};
const toAddress = (n: number) => [24, 16, 8, 0].map((shift) => (n >>> shift) & 255).join('.');

const SCOPES: [string, string][] = [
  ['10.0.0.0/8', 'Private network'],
  ['172.16.0.0/12', 'Private network'],
  ['192.168.0.0/16', 'Private network'],
  ['127.0.0.0/8', 'This computer (loopback)'],
  ['169.254.0.0/16', 'Link-local'],
  ['100.64.0.0/10', 'Shared by a provider (CGNAT)'],
  ['224.0.0.0/4', 'Multicast'],
];

/** Everything about "192.168.1.10/24" or "192.168.1.10 255.255.255.0". Null when it is not an IPv4 network. */
export function subnetInfo(text: string) {
  const [address, size = '32', extra] = text.trim().split(/[\s/]+/);
  const ip = toNumber(address);
  let prefix = /^\d{1,2}$/.test(size) ? Number(size) : NaN;
  const mask = toNumber(size);
  if (mask !== null) {
    const bits = mask.toString(2).padStart(32, '0');
    prefix = /^1*0*$/.test(bits) ? bits.replaceAll('0', '').length : NaN;
  }
  if (ip === null || extra !== undefined || !(prefix <= 32)) return null;

  const total = 2 ** (32 - prefix);
  const network = ip - (ip % total);
  const broadcast = network + total - 1;
  // A /31 joins two routers and a /32 is one address, so neither gives up its first and last address
  const gap = prefix < 31 ? 1 : 0;
  const scope = SCOPES.find(([range]) => {
    const [start, bits] = range.split('/');
    return network - (network % 2 ** (32 - Number(bits))) === toNumber(start) && prefix >= Number(bits);
  });
  return {
    network: toAddress(network),
    prefix,
    broadcast: toAddress(broadcast),
    mask: toAddress(2 ** 32 - total),
    wildcard: toAddress(total - 1),
    first: toAddress(network + gap),
    last: toAddress(broadcast - gap),
    total,
    usable: total - 2 * gap,
    scope: scope?.[1] ?? 'Public',
  };
}
