// Newer than TypeScript's own types. A browser without them rounds long numbers, as JSON.parse does.
const { rawJSON, isRawJSON } = JSON as unknown as {
  rawJSON?: (text: string) => unknown;
  isRawJSON?: (value: unknown) => boolean;
};

/** Like JSON.parse, but a number JavaScript would change (a 19-digit ID, 1.10) becomes an object holding its exact text. */
export const parseJsonExact = (text: string) =>
  JSON.parse(text, (_key, value, context?: { source: string }) =>
    rawJSON && context && typeof value === 'number' && String(value) !== context.source ? rawJSON(context.source) : value
  );

export const isExactNumber = (value: unknown): value is { rawJSON: string } => isRawJSON?.(value) ?? false;

/** Lays out JSON text again without changing any value. Throws when it is not JSON. */
export const formatJson = (text: string, indent: string | number = 2) => JSON.stringify(parseJsonExact(text), null, indent);

/** For JSON.stringify: writes the big integers that YAML gives for long numbers. */
export const writeBigInt = (_key: string, value: unknown) =>
  typeof value === 'bigint' ? (rawJSON?.(String(value)) ?? Number(value)) : value;
