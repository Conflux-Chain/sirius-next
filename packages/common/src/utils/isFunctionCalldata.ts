// Require a four-byte selector and complete hex bytes. Argument validation
// belongs to the ABI decoder, which may also accept trailing bytes.
export const isFunctionCalldata = (input?: string): boolean =>
  !!input &&
  input.startsWith('0x') &&
  input.length >= 10 &&
  input.length % 2 === 0 &&
  !/[^0-9a-fA-F]/.test(input.slice(2));
