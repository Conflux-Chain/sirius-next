import BigNumber from 'bignumber.js';
import { runInNewContext } from 'node:vm';
import {
  toHex,
  toThousands,
  getEllipsStr,
  hex2utf8,
  formatNumber,
  roundToFixedPrecision,
  getPercent,
  getTimeByBlockInterval,
  isLikeBigNumber,
  convertBigNumbersToStrings,
  convertObjBigNumbersToStrings,
  formatLargeNumber,
  mergeDeep,
  viewJson,
  formatABI,
  decodeAANonce,
  validURL,
} from './index';
import { afterEach, describe, expect, test, vi } from 'vitest';

describe('toHex', () => {
  test.each([
    ['0', '0x0'],
    ['123', '0x7b'],
    ['0xABC', '0xabc'],
    ['9007199254740993', '0x20000000000001'],
  ])('converts %s to %s', (value, expected) => {
    expect(toHex(value)).toBe(expected);
  });

  test.each(['abc', '0xzz', undefined])('returns undefined for %s', value => {
    expect(toHex(value)).toBeUndefined();
  });
});

describe('validURL', () => {
  test.each([
    'example.com',
    'a.co',
    'a0.co',
    '0a.co',
    'a-b.example.com',
    'a--b.example.com',
    'https://EXAMPLE.COM',
    'http://example.com:8080/path/to/file?q=one&x=2#part-1',
    'https://example.com/a%20b_~+?q=a+b#part_1',
    '127.0.0.1',
    'http://127.0.0.1:8080/',
    // Preserve legacy syntax checks; this helper does not validate IP ranges
    // or port ranges, and does not impose DNS label length limits.
    'http://999.999.999.999:99999',
    `${'a'.repeat(100)}.com`,
  ])('accepts the existing URL syntax: %s', value => {
    expect(validURL(value)).toBe(true);
  });

  test.each([
    '',
    '0'.repeat(16),
    'localhost',
    'example.c',
    '-example.com',
    'example-.com',
    'example..com',
    'example.com.',
    'https://example.com/with space',
    'https://user:password@example.com',
    'ftp://example.com',
    '//example.com',
    'http://[::1]',
    'https://example.com:abc',
    'https://example.com/#part.name',
  ])('rejects unsupported URL syntax: %s', value => {
    expect(validURL(value)).toBe(false);
  });

  test('rejects long invalid domains without excessive backtracking', () => {
    // Execute the actual implementation in a VM so a regression is interrupted
    // even when synchronous regexp evaluation blocks the test event loop.
    const validate = `(${validURL.toString()})(input)`;
    for (const input of [
      '0'.repeat(32),
      '0'.repeat(100_000),
      `https://${'a'.repeat(100_000)}!`,
      `https://${'a-'.repeat(50_000)}!`,
    ]) {
      expect(runInNewContext(validate, { input }, { timeout: 1000 })).toBe(
        false,
      );
    }
  });
});

describe('toThousands', () => {
  test('should format numbers with no decimals correctly', () => {
    expect(toThousands(1234567)).toBe('1,234,567');
  });

  test('should format string numbers with no decimals correctly', () => {
    expect(toThousands('1234567')).toBe('1,234,567');
  });

  test('should format numbers with decimals correctly', () => {
    expect(toThousands(1234567.89)).toBe('1,234,567.89');
  });

  test('should format string numbers with decimals correctly', () => {
    expect(toThousands('1234567.89')).toBe('1,234,567.89');
  });

  test('should handle empty string', () => {
    expect(toThousands('')).toBe('');
  });

  test('should handle null', () => {
    expect(toThousands(null)).toBe('');
  });

  test('should handle undefined', () => {
    expect(toThousands(undefined)).toBe('');
  });

  test('should handle objects', () => {
    expect(toThousands({})).toBe('');
  });

  test('should handle arrays', () => {
    expect(toThousands([1234567])).toBe('');
  });

  test('should handle zero', () => {
    expect(toThousands(0)).toBe('0');
  });
});

describe('getEllipsStr', () => {
  test('should return the full string when the length is less than or equal to frontNum and endNum is 0', () => {
    expect(getEllipsStr('12345', 5, 0)).toBe('12345');
  });

  test('should return the frontNum characters followed by ellipsis and the last endNum characters', () => {
    expect(getEllipsStr('1234567890', 3, 2)).toBe('123...90');
  });

  test('should return an empty string when input is empty', () => {
    expect(getEllipsStr('', 3, 2)).toBe('');
  });

  test('should handle strings where frontNum is 0', () => {
    expect(getEllipsStr('1234567890', 0, 5)).toBe('...67890');
  });

  test('should return the string with ellipsis when frontNum is negative', () => {
    expect(getEllipsStr('1234567890', -3, 2)).toBe('...90');
  });

  test('should return the string with ellipsis when endNum is negative', () => {
    expect(getEllipsStr('1234567890', 3, -2)).toBe('123...');
  });

  test('should handle strings where both frontNum and endNum are 0', () => {
    expect(getEllipsStr('1234567890', 0, 0)).toBe('...');
  });
});

describe('hex2utf8', () => {
  test('should convert hex string to utf-8 string', () => {
    expect(hex2utf8('68656c6c6f')).toBe('hello'); // 'hello' in hex
  });

  test('should handle hex string with spaces', () => {
    expect(hex2utf8('68 65 6c 6c 6f')).toBe('hello'); // 'hello' with spaces
  });

  test('should decode multibyte utf-8 characters', () => {
    expect(hex2utf8('e38182')).toBe('あ'); // 'あ' in hex (Japanese character)
  });

  test('should return empty string for an empty input', () => {
    expect(hex2utf8('')).toBe('');
  });
});

describe('formatNumber', () => {
  test('returns empty string for invalid number', () => {
    expect(formatNumber('not-a-number')).toBe('');
  });

  test('formats integer without options correctly', () => {
    expect(formatNumber(123456)).toBe('123.456K'); // Assuming toThousands works correctly
  });

  test('formats decimal number without options correctly', () => {
    expect(formatNumber(1234.567)).toBe('1.234K'); // Assuming toThousands works correctly
  });

  // TODO
  // test('respects precision option', () => {
  //   expect(formatNumber(1234.567, { precision: 2 })).toBe('1.23K');
  // });

  test('respects keepDecimal option when false', () => {
    expect(formatNumber(1234, { keepDecimal: false })).toBe('1K');
  });

  test('respects keepZero option when false', () => {
    expect(formatNumber(1234.0, { keepZero: false })).toBe('1.234K');
  });

  test('respects delimiter option', () => {
    expect(formatNumber(123456, { delimiter: ' ' })).toBe('123.456K');
  });

  test('respects withUnit option when false', () => {
    expect(formatNumber(123456, { withUnit: false })).toBe('123,456');
  });

  test('respects unit option', () => {
    expect(formatNumber(123456789, { unit: 'M' })).toBe('123.456M');
  });

  test('handles large numbers correctly', () => {
    expect(formatNumber('123456789012345678901234567890')).toBe('123,456.789Y');
  });

  test('handles BigNumber as input', () => {
    expect(formatNumber(new BigNumber(123456))).toBe('123.456K');
  });
});

describe('roundToFixedPrecision', () => {
  // Test default rounding
  test('rounds to the nearest value with default rounding', () => {
    expect(roundToFixedPrecision(1.005, 2)).toBe('1.01');
  });

  // Test string input with '<'
  test('returns the original string if it includes "<"', () => {
    expect(roundToFixedPrecision('<1.005', 2)).toBe('<1.005');
  });

  // Test rounding down with FLOOR
  test('rounds down to the nearest value with FLOOR method', () => {
    expect(roundToFixedPrecision(1.007, 2, 'FLOOR')).toBe('1.00');
  });

  // Test rounding up with CEIL
  test('rounds up to the nearest value with CEIL method', () => {
    expect(roundToFixedPrecision(1.001, 2, 'CEIL')).toBe('1.01');
  });

  // Test negative number rounding
  test('correctly rounds a negative number', () => {
    expect(roundToFixedPrecision(-1.005, 2)).toBe('-1.00');
  });

  // Test rounding with no decimals
  test('handles numbers with no decimal places', () => {
    expect(roundToFixedPrecision(1, 2)).toBe('1.00');
  });

  // Test zero precision
  test('handles zero precision', () => {
    expect(roundToFixedPrecision(1.7777, 0)).toBe('2');
  });

  // Test high precision
  test('handles high precision', () => {
    expect(roundToFixedPrecision(1.7777777, 5)).toBe('1.77778');
  });

  // Test string with suffix
  test('preserves non-numeric suffix in strings', () => {
    expect(roundToFixedPrecision('123K', 2)).toBe('123.00K');
  });

  // Test string with prefix and suffix
  test('handles strings with both prefix and suffix', () => {
    expect(roundToFixedPrecision('+123abc', 2)).toBe('123.00abc');
  });

  // Test incorrect rounding method
  test('defaults to ROUND method when an incorrect method is provided', () => {
    expect(roundToFixedPrecision(1.005, 2, 'INVALID')).toBe('1.01');
  });

  // Test empty string
  test('returns zero with specified precision for an empty string', () => {
    expect(roundToFixedPrecision('', 2)).toBe('--');
  });

  // Test non-numeric string
  test('returns NaN when the string is non-numeric', () => {
    expect(roundToFixedPrecision('abc', 2)).toBe('NaN');
  });
});

describe('getPercent', () => {
  test('returns 0% when dividend is 0', () => {
    expect(getPercent(1, 0)).toBe('0%');
  });

  test('calculates percentage correctly without precision', () => {
    const divisor = 25;
    const dividend = 200;
    expect(getPercent(divisor, dividend)).toBe('12.5%');
  });

  test('calculates percentage correctly with precision', () => {
    const divisor = 25;
    const dividend = 200;
    const precision = 2;
    expect(getPercent(divisor, dividend, precision)).toBe('12.50%');
  });

  test('returns 100% when percentage is exactly 100 with precision', () => {
    const divisor = 200;
    const dividend = 200;
    const precision = 2;
    expect(getPercent(divisor, dividend, precision)).toBe('100%');
  });

  test('returns 0% when percentage is exactly 0 with precision', () => {
    const divisor = 0;
    const dividend = 200;
    const precision = 2;
    expect(getPercent(divisor, dividend, precision)).toBe('0%');
  });

  test('handles string inputs', () => {
    expect(getPercent('50', '100')).toBe('50%');
  });

  test('handles BigNumber inputs', () => {
    const divisor = new BigNumber(1);
    const dividend = new BigNumber(2);
    expect(getPercent(divisor, dividend)).toBe('50%');
  });

  test('handles precision when percentage is less than 1%', () => {
    const divisor = 1;
    const dividend = 200;
    const precision = 2;
    expect(getPercent(divisor, dividend, precision)).toBe('0.50%');
  });
});

describe('getTimeByBlockInterval', () => {
  test('returns 0 for all values when minuend and subtrahend are 0', () => {
    const result = getTimeByBlockInterval(0, 0);
    expect(result).toEqual({ days: 0, hours: 0, seconds: 0 });
  });

  test('calculates time correctly for positive intervals', () => {
    const minuend = 180000; // 50 hours in seconds
    const subtrahend = 0;
    const result = getTimeByBlockInterval(minuend, subtrahend);
    expect(result).toEqual({ days: 1, hours: 1, seconds: 90000 });
  });

  test('calculates time correctly when minuend is less than subtrahend', () => {
    const minuend = 0;
    const subtrahend = 180000; // 50 hours in seconds
    const result = getTimeByBlockInterval(minuend, subtrahend);
    expect(result).toEqual({ days: -2, hours: 23, seconds: -90000 });
  });
});

describe('isLikeBigNumber', () => {
  test('returns false for null', () => {
    expect(isLikeBigNumber(null)).toBe(false);
  });

  test('returns false for undefined', () => {
    expect(isLikeBigNumber(undefined)).toBe(false);
  });

  test('returns false for a number', () => {
    expect(isLikeBigNumber(123)).toBe(false);
  });

  test('returns false for a string', () => {
    expect(isLikeBigNumber('123')).toBe(false);
  });

  test('returns false for an array', () => {
    expect(isLikeBigNumber([1, 2, 3])).toBe(false);
  });

  test('returns false for a non-BigNumber object', () => {
    expect(isLikeBigNumber({ a: 1, b: 2 })).toBe(false);
  });

  test('returns false for an object missing BigNumber properties', () => {
    expect(isLikeBigNumber({ s: 1, e: 2 })).toBe(false);
  });

  test('returns true for an object with BigNumber-like properties', () => {
    expect(isLikeBigNumber({ s: 1, e: 2, c: [1, 2, 3] })).toBe(true);
  });

  test('returns false for a function', () => {
    expect(isLikeBigNumber(() => {})).toBe(false);
  });

  test('returns false for a BigNumber-like object with non-array c', () => {
    expect(isLikeBigNumber({ s: 1, e: 2, c: 'not-an-array' })).toBe(false);
  });

  test('returns true for a BigNumber instance', () => {
    const bigNumberInstance = new BigNumber(123);
    expect(isLikeBigNumber(bigNumberInstance)).toBe(true);
  });
});

describe('Conversion functions', () => {
  const bigNumber1 = new BigNumber('123456789012345678901234567890');
  const bigNumber2 = new BigNumber('987654321098765432109876543210');
  const nestedArrayInput = [1, 'string', bigNumber1, [2, bigNumber2]];
  const nestedObjectInput = {
    num: 1,
    str: 'string',
    bNum: bigNumber1,
    arr: [2, bigNumber2],
    obj: {
      bNum: bigNumber2,
    },
  };

  describe('convertBigNumbersToStrings', () => {
    test('converts BigNumber elements in an array to strings', () => {
      const expectedOutput = [
        1,
        'string',
        bigNumber1.toString(10),
        [2, bigNumber2.toString(10)],
      ];
      expect(convertBigNumbersToStrings(nestedArrayInput)).toEqual(
        expectedOutput,
      );
    });

    test('handles nested arrays', () => {
      const nestedInput = [bigNumber1, [bigNumber2]];
      const expectedOutput = [
        bigNumber1.toString(10),
        [bigNumber2.toString(10)],
      ];
      expect(convertBigNumbersToStrings(nestedInput)).toEqual(expectedOutput);
    });
  });

  describe('convertObjBigNumbersToStrings', () => {
    test('converts BigNumber elements in an object to strings', () => {
      const expectedOutput = {
        num: 1,
        str: 'string',
        bNum: bigNumber1.toString(10),
        arr: [2, bigNumber2.toString(10)],
        obj: {
          bNum: bigNumber2.toString(10),
        },
      };
      expect(convertObjBigNumbersToStrings(nestedObjectInput)).toEqual(
        expectedOutput,
      );
    });

    test('handles nested objects', () => {
      const nestedInput = { bNum: bigNumber1, obj: { bNum: bigNumber2 } };
      const expectedOutput = {
        bNum: bigNumber1.toString(10),
        obj: { bNum: bigNumber2.toString(10) },
      };
      expect(convertObjBigNumbersToStrings(nestedInput)).toEqual(
        expectedOutput,
      );
    });
  });
});

describe('formatLargeNumber', () => {
  test('handles invalid number and returns null value with empty unit', () => {
    expect(formatLargeNumber('invalid')).toEqual({ value: null, unit: '' });
  });

  test('formats number less than T (tera) without unit', () => {
    expect(formatLargeNumber('1234567890')).toEqual({
      value: '1234567890',
      unit: '',
    });
  });

  test('formats number in T (tera) with unit', () => {
    expect(formatLargeNumber('1000000000000')).toEqual({
      value: '1',
      unit: 'T',
    });
  });

  test('formats number in P (peta) with unit', () => {
    expect(formatLargeNumber('1000000000000000')).toEqual({
      value: '1',
      unit: 'P',
    });
  });

  test('formats number in E (exa) with unit', () => {
    expect(formatLargeNumber('1000000000000000000')).toEqual({
      value: '1',
      unit: 'E',
    });
  });

  test('formats large BigNumber with unit', () => {
    const number = new BigNumber('1e21');
    expect(formatLargeNumber(number)).toEqual({ value: '1000', unit: 'E' });
  });

  test('formats string representing a large number with unit', () => {
    const number = '1e21';
    expect(formatLargeNumber(number)).toEqual({ value: '1000', unit: 'E' });
  });

  test('formats negative numbers correctly', () => {
    expect(formatLargeNumber('-1000000000000')).toEqual({
      value: '-1000000000000',
      unit: '',
    });
  });

  test('formats fractional numbers correctly', () => {
    expect(formatLargeNumber('1234567890123.4567')).toEqual({
      value: '1.2345678901234567',
      unit: 'T',
    });
  });
});

describe('mergeDeep', () => {
  test('should return an empty object when no arguments are provided', () => {
    expect(mergeDeep()).toEqual({});
  });

  test('should merge two flat objects', () => {
    const obj1 = { a: 1, b: 2 };
    const obj2 = { b: 3, c: 4 };
    expect(mergeDeep(obj1, obj2)).toEqual({ a: 1, b: 3, c: 4 });
  });

  test('should not change the original objects', () => {
    const obj1 = { a: 1, b: 2 };
    const obj2 = { b: 3, c: 4 };
    mergeDeep(obj1, obj2);
    expect(obj1).toEqual({ a: 1, b: 2 });
    expect(obj2).toEqual({ b: 3, c: 4 });
  });

  test('should merge nested objects', () => {
    const obj1 = { a: { x: 1 }, b: 2 };
    const obj2 = { a: { y: 2 }, b: 3 };
    expect(mergeDeep(obj1, obj2)).toEqual({ a: { x: 1, y: 2 }, b: 3 });
  });

  test('should merge objects with array values', () => {
    const obj1 = { a: [1, 2], b: 2 };
    const obj2 = { a: [3, 4], b: 3 };
    expect(mergeDeep(obj1, obj2)).toEqual({ a: [1, 2, 3, 4], b: 3 });
  });

  test('should merge multiple source objects', () => {
    const obj1 = { a: 1 };
    const obj2 = { b: 2 };
    const obj3 = { c: 3 };
    expect(mergeDeep(obj1, obj2, obj3)).toEqual({ a: 1, b: 2, c: 3 });
  });

  test('should handle non-object arguments', () => {
    const obj1 = { a: 1 };
    const obj2 = null;
    const obj3 = undefined;
    const obj4 = { b: 2 };
    expect(mergeDeep(obj1, obj2, obj3, obj4)).toEqual({ a: 1, b: 2 });
  });

  test('should override values in the order they are provided', () => {
    const obj1 = { a: { x: 1, y: 1 }, b: 1 };
    const obj2 = { a: { x: 2 }, b: 2 };
    const obj3 = { a: { y: 3 }, b: 3 };
    expect(mergeDeep(obj1, obj2, obj3)).toEqual({ a: { x: 2, y: 3 }, b: 3 });
  });

  test('should merge objects with different structures', () => {
    const obj1 = { a: { x: 1 }, b: [1, 2] };
    const obj2 = { a: 1, b: { x: 1 } };
    expect(mergeDeep(obj1, obj2)).toEqual({ a: 1, b: { x: 1 } });
  });
});

describe('viewJson', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('renders quotes and markup as plain JSON text in a separate window', async () => {
    const popup = {
      document: document.implementation.createHTMLDocument(),
      opener: window,
    } as Window;
    const open = vi.spyOn(window, 'open').mockReturnValue(popup);
    const data = { messages: ["Owner's <b>余额</b> & #1", '50%'], status: 1 };

    await viewJson(data);

    expect(open).toHaveBeenCalledWith('about:blank', '_blank');
    expect(popup.opener).toBeNull();
    const pre = popup.document.querySelector('pre');
    expect(pre?.textContent).toBe(JSON.stringify(data, null, 2));
    expect(pre?.childElementCount).toBe(0);
  });

  test('handles a blocked popup', async () => {
    vi.spyOn(window, 'open').mockReturnValue(null);

    await expect(viewJson({})).resolves.toBeUndefined();
  });
});

describe('formatABI', () => {
  test('return full formatted abi by default', () => {
    expect(
      formatABI(
        '["function transferFrom(address, address, uint256)", "event Transfer(address from, address to, uint256 value)"]',
      ),
    ).toEqual([
      'function transferFrom(address, address, uint256)',
      'event Transfer(address from, address to, uint256 value)',
    ]);
  });

  test('should return minimal formatted abi', () => {
    expect(
      formatABI(
        '["function transferFrom(address from, address to, uint256 value)", "event Transfer(address from, address to, uint256 value)"]',
        {
          minimal: true,
        },
      ),
    ).toEqual([
      'function transferFrom(address,address,uint256)',
      'event Transfer(address,address,uint256)',
    ]);
  });

  test('return json formatted abi', () => {
    const abiString = formatABI(
      '["function transferFrom(address from, address to, uint256 value)", "event Transfer(address from, address to, uint256 value)"]',
      {
        json: true,
      },
    );
    const abi = JSON.parse(abiString);
    expect(abi[0].name).toEqual('transferFrom');
    expect(abi[0].inputs[0].name).toEqual('from');
    expect(abi[0].inputs[1].name).toEqual('to');
    expect(abi[0].inputs[2].name).toEqual('value');
    expect(abi[1].name).toEqual('Transfer');
    expect(abi[1].inputs[0].name).toEqual('from');
    expect(abi[1].inputs[1].name).toEqual('to');
    expect(abi[1].inputs[2].name).toEqual('value');
  });

  test('empty abi is not allowed by default', () => {
    try {
      formatABI('[]');
    } catch (error: any) {
      expect(error?.message).toBe('abi is empty');
    }
  });
  test('empty abi is allowed when allowEmpty is true', () => {
    expect(formatABI('[]', { allowEmpty: true })).toEqual([]);
  });

  test('type is not allowed when allowTypes is provided', () => {
    try {
      formatABI(
        '["function transferFrom(address from, address to, uint256 value)", "event Transfer(address from, address to, uint256 value)"]',
        {
          allowTypes: ['function'],
        },
      );
    } catch (error: any) {
      expect(error?.message).toBe('type is not allowed');
    }
  });

  test('type is not allowed when allowTypes is provided', () => {
    try {
      formatABI(
        '["function transferFrom(address from, address to, uint256 value)", "event Transfer(address from, address to, uint256 value)"]',
        {
          allowTypes: ['function'],
        },
      );
    } catch (error: any) {
      expect(error?.message).toBe('type is not allowed');
    }
  });

  test('function param name is required when nameRequired is true', () => {
    try {
      formatABI(
        '["function transferFrom(address, address to, uint256 value)", "event Transfer(address from, address to, uint256 value)"]',
        {
          nameRequired: true,
        },
      );
    } catch (error: any) {
      expect(error?.message).toBe('name is required');
    }
  });
});

describe('decodeAANonce', () => {
  const TWO_POW_64 = new BigNumber(2).pow(64);

  test('should decode zero nonce', () => {
    expect(decodeAANonce('0')).toEqual({
      originNonce: '0',
      key: '0',
      nonce: '0',
      keyHex: '0x000000000000000000000000000000000000000000000000',
    });
  });

  test('should keep values below 2^64 in nonce', () => {
    expect(decodeAANonce(TWO_POW_64.minus(1))).toEqual({
      originNonce: '18446744073709551615',
      key: '0',
      nonce: '18446744073709551615',
      keyHex: '0x000000000000000000000000000000000000000000000000',
    });
  });

  test('should split key and nonce from a packed nonce', () => {
    const originNonce = TWO_POW_64.multipliedBy(123).plus(456);

    expect(decodeAANonce(originNonce.toFixed(0))).toEqual({
      originNonce: '2268949521066274849224',
      key: '123',
      nonce: '456',
      keyHex: '0x00000000000000000000000000000000000000000000007b',
    });
  });

  test('should accept BigNumber input', () => {
    const originNonce = TWO_POW_64.multipliedBy(16).plus(15);

    expect(decodeAANonce(originNonce)).toEqual({
      originNonce: '295147905179352825871',
      key: '16',
      nonce: '15',
      keyHex: '0x000000000000000000000000000000000000000000000010',
    });
  });

  test('should reject negative or fractional nonce', () => {
    expect(() => decodeAANonce('-1')).toThrow(
      'nonce must be a non-negative integer',
    );
    expect(() => decodeAANonce('1.1')).toThrow(
      'nonce must be a non-negative integer',
    );
  });
});
