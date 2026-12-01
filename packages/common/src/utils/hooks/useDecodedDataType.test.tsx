import { act, renderHook } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { useDecodedDataType } from './useDecodedDataType';

const CONTRACT = '0x1111111111111111111111111111111111111111';
const input = `0xa9059cbb${'0'.repeat(64)}` as const;
const decodedData = {
  decodedParams: { functionName: 'transfer', args: [42n] },
};
type Options = Parameters<typeof useDecodedDataType>[0];

const renderType = (options: Partial<Options> = {}) =>
  renderHook(() => useDecodedDataType({ to: CONTRACT, input, ...options }))
    .result.current;

describe('useDecodedDataType', () => {
  test.each([
    '',
    '0x',
    '0xa905',
    '0xa9059cb',
    '0xa9059cbb0',
    '0xa9059cbg',
    'a9059cbb',
    '0xa9059cbb\n',
    `0xa9059cbb${'z'.repeat(64)}`,
  ])('keeps only original and UTF-8 views for %j', invalidInput => {
    for (const data of [undefined, decodedData, { failed: true }]) {
      const result = renderType({
        input: invalidInput as Options['input'],
        decodedData: data,
      });

      expect(result.dataTypeList).toEqual(['original', 'utf8']);
      expect(result.dataType).toBe('utf8');
      expect(result.tip).toBeUndefined();
    }
  });

  test.each(['0xa9059cbb', input, '0xA9059CBB'] as const)(
    'allows general decoding for %s',
    data => {
      const result = renderType({ input: data });

      expect(result.dataTypeList).toEqual([
        'original',
        'utf8',
        'generalDecode',
      ]);
      expect(result.dataType).toBe('generalDecode');
      expect(result.tip).toBe('contract.abiNotUploaded');
    },
  );

  test('allows ABI decoding with complete trailing bytes', () => {
    const result = renderType({ input: `${input}ab`, decodedData });

    expect(result.dataTypeList).toEqual([
      'original',
      'utf8',
      'json',
      'optimizationDecode',
    ]);
    expect(result.dataType).toBe('optimizationDecode');
    expect(result.tip).toBe('');
  });

  test.each([
    ['contract.similarWarning', { ...decodedData, similarWarning: true }],
    ['contract.abiError', { failed: true }],
  ] as const)('preserves ABI feedback for valid input: %s', (tip, data) => {
    expect(renderType({ decodedData: data }).tip).toBe(tip);
  });

  test.each([{ to: undefined }, { isContractCreated: true }])(
    'keeps only the original view for %j',
    options => {
      const result = renderType({ ...options, decodedData });

      expect(result.dataTypeList).toEqual(['original']);
      expect(result.dataType).toBe('original');
      expect(result.tip).toBeUndefined();
    },
  );

  test('falls back from a selected ABI view when input becomes invalid', () => {
    const { result, rerender } = renderHook(
      ({ data }: { data: Options['input'] }) =>
        useDecodedDataType({ to: CONTRACT, input: data, decodedData }),
      { initialProps: { data: input } },
    );

    act(() => result.current.setDataType('json'));
    expect(result.current.dataType).toBe('json');
    rerender({ data: '0xa905' });
    expect(result.current.dataTypeList).toEqual(['original', 'utf8']);
    expect(result.current.dataType).toBe('utf8');
    expect(result.current.tip).toBeUndefined();

    act(() => result.current.setDataType('optimizationDecode'));
    expect(result.current.dataType).toBe('utf8');
    rerender({ data: input });
    expect(result.current.dataTypeList).toContain('json');
    expect(result.current.dataType).toBe('json');
  });
});
