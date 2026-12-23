const matches = (v: unknown, pattern: RegExp): v is string =>
  typeof v === 'string' && pattern.test(v);
export const receiptId = (v: unknown): v is string =>
  matches(v, /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}(?![\s\S])/) &&
  v !== '00000000-0000-0000-0000-000000000000';
export const receiptPieces = (v: unknown): v is string =>
  matches(v, /^(?:[1-9][0-9]{0,5}|1000000)(?![\s\S])/);
