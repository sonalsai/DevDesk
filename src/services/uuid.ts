/** A UUID that starts with the time, so newer ones sort after older ones. */
export function uuidV7(time = Date.now()): string {
  const start = time.toString(16).padStart(12, '0');
  // The version and variant are in the same places as in version 4
  return `${start.slice(0, 8)}-${start.slice(8)}-7${crypto.randomUUID().slice(15)}`;
}
