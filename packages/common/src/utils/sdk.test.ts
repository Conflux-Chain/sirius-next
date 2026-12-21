import { afterEach, describe, expect, test } from 'vitest';
import {
  encodeFunctionData,
  encodeFunctionResult,
  encodeAbiParameters,
  toFunctionSelector,
} from 'viem';
import { formatAbiItem as formatCoreAbiItem } from 'cive/utils';
import type { Abi } from 'viem';
import { useEnv } from '../store';
import {
  decodeErrorResult,
  decodeFunctionData,
  decodeFunctionResult,
} from './sdk';

// Helper: build error calldata = 4-byte selector + ABI-encoded params.
// viem's encodeErrorResult only returns the selector in v2, so we build it manually.
function buildErrorCalldata(
  errorName: string,
  inputTypes: { name: string; type: string }[],
  values: unknown[],
): `0x${string}` {
  // Use cive's formatAbiItem for selector computation (same as sdk.ts core path)
  const abiItem = {
    type: 'error' as const,
    name: errorName,
    inputs: inputTypes,
  };
  const selector = toFunctionSelector(formatCoreAbiItem(abiItem));
  if (values.length === 0) return selector;
  const encoded = encodeAbiParameters(inputTypes, values);
  return (selector + encoded.slice(2)) as `0x${string}`;
}

// ABI for testing – uses only non-address primitive types to avoid
// core vs. evm base32/hex address representation differences.
const testAbi: Abi = [
  {
    type: 'function',
    name: 'getValue',
    inputs: [{ name: 'key', type: 'uint256' }],
    outputs: [{ name: 'value', type: 'uint256' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'setValues',
    inputs: [
      { name: 'a', type: 'uint256' },
      { name: 'b', type: 'uint256' },
    ],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'error',
    name: 'InvalidValue',
    inputs: [{ name: 'value', type: 'uint256' }],
  },
  {
    type: 'error',
    name: 'Paused',
    inputs: [],
  },
];

const overloadedResultAbi: Abi = [
  {
    type: 'function',
    name: 'calc',
    inputs: [{ name: 'a', type: 'uint256' }],
    outputs: [{ name: 'value', type: 'uint256' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'calc',
    inputs: [
      { name: 'a', type: 'uint256' },
      { name: 'b', type: 'uint256' },
    ],
    outputs: [{ name: 'ok', type: 'bool' }],
    stateMutability: 'view',
  },
];

describe('Core address decoding', () => {
  afterEach(() => {
    useEnv.getState().SET_ENV_CONFIG({});
  });

  test('requires a network for address arguments, results and errors', () => {
    const address = '0x179163079538236a96256f001f8eabf2dcebded0';
    const inputs = [{ name: 'owner', type: 'address' }];
    const abi: Abi = [
      {
        type: 'function',
        name: 'ownerOf',
        stateMutability: 'view',
        inputs,
        outputs: inputs,
      },
      { type: 'error', name: 'InvalidOwner', inputs },
    ];
    const call = encodeFunctionData({
      abi,
      functionName: 'ownerOf',
      args: [address],
    });
    const result = encodeAbiParameters(inputs, [address]);
    const error = buildErrorCalldata('InvalidOwner', inputs, [address]);
    const params = { abi, space: 'core' } as const;
    const decoders = [
      () => decodeFunctionData({ ...params, data: call }).args?.[0],
      () =>
        decodeFunctionResult({
          ...params,
          data: result,
          functionName: 'ownerOf',
        }),
      () => decodeErrorResult({ ...params, data: error }).args?.[0],
    ];

    for (const decode of decoders) expect(decode).toThrow(/network id/i);
    useEnv.getState().SET_ENV_CONFIG({ ENV_NETWORK_ID: 1029 });
    for (const decode of decoders) expect(decode()).toMatch(/^cfx:/i);
    useEnv.getState().SET_ENV_CONFIG({ ENV_NETWORK_ID: 0xfffffffe });
    for (const decode of decoders) expect(decode()).toMatch(/^net4294967294:/i);
  });

  test('only requires a network for addresses present in a nested array', () => {
    const vector = {
      type: 'tuple[]',
      components: [{ name: 'owner', type: 'address' }],
    } as const;
    const abi: Abi = [
      {
        type: 'function',
        name: 'owners',
        stateMutability: 'view',
        inputs: [],
        outputs: [vector],
      },
    ];
    const decode = (owners: { owner: `0x${string}` }[]) =>
      decodeFunctionResult({
        abi,
        data: encodeAbiParameters([vector], [owners]),
        functionName: 'owners',
        space: 'core',
      });

    expect(decode([])).toEqual([]);
    expect(() =>
      decode([{ owner: '0x179163079538236a96256f001f8eabf2dcebded0' }]),
    ).toThrow(/network id/i);
  });
});

describe('decodeFunctionData', () => {
  test('evm: decodes single-param function calldata', () => {
    const calldata = encodeFunctionData({
      abi: testAbi,
      functionName: 'getValue',
      args: [42n],
    });

    const result = decodeFunctionData({
      data: calldata,
      abi: testAbi,
      space: 'evm',
    });
    expect(result.functionName).toBe('getValue');
    expect(result.args).toEqual([42n]);
  });

  test('evm: decodes multi-param function calldata', () => {
    const calldata = encodeFunctionData({
      abi: testAbi,
      functionName: 'setValues',
      args: [100n, 200n],
    });

    const result = decodeFunctionData({
      data: calldata,
      abi: testAbi,
      space: 'evm',
    });
    expect(result.functionName).toBe('setValues');
    expect(result.args).toEqual([100n, 200n]);
  });

  test('core: decodes single-param function calldata', () => {
    const calldata = encodeFunctionData({
      abi: testAbi,
      functionName: 'getValue',
      args: [99n],
    });

    const result = decodeFunctionData({
      data: calldata,
      abi: testAbi,
      space: 'core',
    });
    expect(result.functionName).toBe('getValue');
    expect(result.args).toEqual([99n]);
  });

  test('core: decodes multi-param function calldata', () => {
    const calldata = encodeFunctionData({
      abi: testAbi,
      functionName: 'setValues',
      args: [1n, 2n],
    });

    const result = decodeFunctionData({
      data: calldata,
      abi: testAbi,
      space: 'core',
    });
    expect(result.functionName).toBe('setValues');
    expect(result.args).toEqual([1n, 2n]);
  });
});

describe('decodeFunctionResult', () => {
  test('evm: decodes function result', () => {
    const encoded = encodeFunctionResult({
      abi: testAbi,
      functionName: 'getValue',
      result: 12345n,
    });

    const result = decodeFunctionResult({
      data: encoded,
      abi: testAbi,
      functionName: 'getValue',
      space: 'evm',
    });
    expect(result).toEqual(12345n);
  });

  test('core: decodes function result', () => {
    const encoded = encodeFunctionResult({
      abi: testAbi,
      functionName: 'getValue',
      result: 99999n,
    });

    const result = decodeFunctionResult({
      data: encoded,
      abi: testAbi,
      functionName: 'getValue',
      space: 'core',
    });
    expect(result).toEqual(99999n);
  });

  test('evm: decodes function result when functionName is methodId', () => {
    const encoded = encodeFunctionResult({
      abi: testAbi,
      functionName: 'getValue',
      result: 54321n,
    });
    const methodId = toFunctionSelector('getValue(uint256)');

    const result = decodeFunctionResult({
      data: encoded,
      abi: testAbi,
      functionName: methodId,
      space: 'evm',
    });
    expect(result).toEqual(54321n);
  });

  test('core: decodes function result when functionName is methodId', () => {
    const encoded = encodeFunctionResult({
      abi: testAbi,
      functionName: 'getValue',
      result: 888n,
    });
    const methodId = toFunctionSelector('getValue(uint256)');

    const result = decodeFunctionResult({
      data: encoded,
      abi: testAbi,
      functionName: methodId,
      space: 'core',
    });
    expect(result).toEqual(888n);
  });

  test('evm: resolves overloaded function result by methodId', () => {
    const encoded = encodeAbiParameters([{ name: 'ok', type: 'bool' }], [true]);
    const methodId = toFunctionSelector('calc(uint256,uint256)');

    const result = decodeFunctionResult({
      data: encoded,
      abi: overloadedResultAbi,
      functionName: methodId,
      space: 'evm',
    });
    expect(result).toBe(true);
  });

  test('core: resolves overloaded function result by methodId', () => {
    const encoded = encodeAbiParameters([{ name: 'ok', type: 'bool' }], [true]);
    const methodId = toFunctionSelector('calc(uint256,uint256)');

    const result = decodeFunctionResult({
      data: encoded,
      abi: overloadedResultAbi,
      functionName: methodId,
      space: 'core',
    });
    expect(result).toBe(true);
  });

  test('evm: decodes empty output for no-return function by methodId', () => {
    const methodId = toFunctionSelector('setValues(uint256,uint256)');

    const result = decodeFunctionResult({
      data: '0x',
      abi: testAbi,
      functionName: methodId,
      space: 'evm',
    });
    expect(result).toBeUndefined();
  });

  test('core: decodes empty output for no-return function by methodId', () => {
    const methodId = toFunctionSelector('setValues(uint256,uint256)');

    const result = decodeFunctionResult({
      data: '0x',
      abi: testAbi,
      functionName: methodId,
      space: 'core',
    });
    expect(result).toBeUndefined();
  });
});

describe('decodeErrorResult', () => {
  test('evm: decodes error with inputs', () => {
    const encoded = buildErrorCalldata(
      'InvalidValue',
      [{ name: 'value', type: 'uint256' }],
      [500n],
    );

    const result = decodeErrorResult({
      data: encoded,
      abi: testAbi,
      space: 'evm',
    });
    expect(result.errorName).toBe('InvalidValue');
    expect(result.args).toEqual([500n]);
  });

  test('evm: decodes error without inputs', () => {
    const encoded = buildErrorCalldata('Paused', [], []);

    const result = decodeErrorResult({
      data: encoded,
      abi: testAbi,
      space: 'evm',
    });
    expect(result.errorName).toBe('Paused');
  });

  test('core: decodes error with inputs using selector matching', () => {
    const encoded = buildErrorCalldata(
      'InvalidValue',
      [{ name: 'value', type: 'uint256' }],
      [500n],
    );

    const result = decodeErrorResult({
      data: encoded,
      abi: testAbi,
      space: 'core',
    });
    expect(result.errorName).toBe('InvalidValue');
    expect(result.args).toEqual([500n]);
  });

  test('core: decodes error without inputs', () => {
    const encoded = buildErrorCalldata('Paused', [], []);

    const result = decodeErrorResult({
      data: encoded,
      abi: testAbi,
      space: 'core',
    });
    expect(result.errorName).toBe('Paused');
    expect(result.args).toBeUndefined();
  });

  test('core: selector is matched against ABI items', () => {
    // The core decodeErrorResult path uses toFunctionSelector(formatCoreAbiItem(x)).
    // Verify the selector embedded in the calldata matches the expected value.
    const inputs = [{ name: 'value', type: 'uint256' }];
    const encoded = buildErrorCalldata('InvalidValue', inputs, [42n]);

    // Selector is the first 10 characters ("0x" + 4 bytes)
    const embeddedSelector = encoded.slice(0, 10);
    const expectedSelector = toFunctionSelector(
      formatCoreAbiItem({ type: 'error', name: 'InvalidValue', inputs }),
    );

    expect(embeddedSelector).toBe(expectedSelector);

    const result = decodeErrorResult({
      data: encoded,
      abi: testAbi,
      space: 'core',
    });
    expect(result.errorName).toBe('InvalidValue');
    expect(result.args).toEqual([42n]);
  });

  test('core: throws for data with fewer than 10 hex characters (less than 4 bytes)', () => {
    expect(() =>
      decodeErrorResult({
        data: '0x1234' as `0x${string}`,
        abi: testAbi,
        space: 'core',
      }),
    ).toThrow('Invalid data');
  });

  test('core: throws for data not starting with 0x', () => {
    expect(() =>
      decodeErrorResult({
        data: 'deadbeef0000' as `0x${string}`,
        abi: testAbi,
        space: 'core',
      }),
    ).toThrow('Invalid data');
  });

  test('core: throws when selector does not match any ABI error', () => {
    // Use a selector that is not in the ABI
    const unknownData =
      '0xdeadbeef0000000000000000000000000000000000000000000000000000000000000000' as `0x${string}`;
    expect(() =>
      decodeErrorResult({ data: unknownData, abi: testAbi, space: 'core' }),
    ).toThrow(/not found abi item for error signature/);
  });
});
