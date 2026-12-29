import { describe, expect, test } from 'vitest';
import { formatValuesToArgs } from './utils';

describe('formatValuesToArgs', () => {
  test.each([true, false])(
    'decodes newlines in single-line string inputs with forJSSDK=%s',
    forJSSDK => {
      const val = String.raw`\n第一行\n\n第二行\n`;
      const fields = { message: { type: 'string', val } };

      expect(formatValuesToArgs(fields, false, forJSSDK).args).toEqual([
        '\n第一行\n\n第二行\n',
      ]);
      expect(fields.message.val).toBe(val);
    },
  );

  test('allows literal backslash-n and preserves other text', () => {
    const fields = {
      literal: { type: 'string', val: String.raw`a\\nb` },
      prefixed: { type: 'string', val: String.raw`a\\\nb` },
      other: { type: 'string', val: 'a\nb\\t<br/>\\\\server' },
      empty: undefined,
    };

    expect(formatValuesToArgs(fields, false).args).toEqual([
      'a\\nb',
      'a\\\nb',
      fields.other.val,
      '',
    ]);
  });

  test('decodes JSON strings in arrays and tuples exactly once', () => {
    const lines = ['a\nb', 'a\\nb'];
    const fields = {
      list: { type: 'string[]', val: JSON.stringify(lines) },
      tuple: { type: 'tuple', val: JSON.stringify({ lines }) },
    };

    expect(formatValuesToArgs(fields, false).args).toEqual([lines, { lines }]);
  });
});
