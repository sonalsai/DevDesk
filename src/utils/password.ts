/** A random password with at least one character of every kind, e.g. ['ABC…', '0123…']. Empty when no kind is chosen. */
export function createPassword(length: number, kinds: string[]): string {
  const all = kinds.join('');
  if (!all) return '';
  for (;;) {
    const password = Array.from(crypto.getRandomValues(new Uint32Array(length)), (n) => all[n % all.length]).join('');
    // Drawing again keeps every valid password equally likely
    if (kinds.every((kind) => [...kind].some((c) => password.includes(c)))) return password;
  }
}
