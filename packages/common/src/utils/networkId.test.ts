import { afterEach, describe, expect, test, vi } from 'vitest';
import { useEnv } from '../store';
import { LOCALSTORAGE_KEYS_MAP, NETWORK_ID } from './constants';
import {
  getInitialNetworkId,
  getNetworkId,
  parseNetworkId,
  resolveNetworkId,
} from './networkId';

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.removeItem(LOCALSTORAGE_KEYS_MAP.networkId);
  useEnv.setState({ ENV_CONFIG: {} });
});

describe('network ID resolution', () => {
  test.each([
    null,
    undefined,
    '',
    '  ',
    0,
    '0',
    -1,
    '-1',
    1.5,
    '1.5',
    '1e3',
    '0x1',
    'foo',
    false,
    true,
    NaN,
    Infinity,
    0xffffffff,
    '4294967295',
    0x100000000,
    '4294967296',
    Number.MAX_SAFE_INTEGER + 1,
    '9007199254740992',
  ])('rejects %j and uses the environment fallback', value => {
    expect(parseNetworkId(value)).toBeUndefined();
    expect(resolveNetworkId(value, 1029)).toBe(1029);
  });

  test('prefers a valid deployment ID and normalizes decimal strings', () => {
    expect(resolveNetworkId(' 12345 ', 8888)).toBe(12345);
    expect(resolveNetworkId(null, '71')).toBe(71);
    expect(resolveNetworkId('0', -1)).toBeUndefined();
  });

  test('accepts the largest Core ID and ignores out-of-range cache entries', () => {
    expect(parseNetworkId(0xfffffffe)).toBe(4294967294);
    localStorage.setItem(LOCALSTORAGE_KEYS_MAP.networkId, '4294967294');
    expect(getInitialNetworkId(1029)).toBe(4294967294);

    for (const invalid of ['4294967295', '4294967296']) {
      localStorage.setItem(LOCALSTORAGE_KEYS_MAP.networkId, invalid);
      expect(getInitialNetworkId(1029)).toBe(1029);
      expect(() => getInitialNetworkId(invalid)).toThrow(
        'Invalid or missing network ID',
      );
    }
  });

  test.each([1029, 1, 8888, 1030, 71, 8889])(
    'starts with network %i without persisting an unconfirmed ID',
    networkId => {
      expect(getInitialNetworkId(networkId)).toBe(networkId);
      expect(localStorage.getItem(LOCALSTORAGE_KEYS_MAP.networkId)).toBeNull();
      localStorage.setItem(LOCALSTORAGE_KEYS_MAP.networkId, '0');
      expect(getInitialNetworkId(networkId)).toBe(networkId);
    },
  );

  test('applies configuration changes on the next load', () => {
    const { SET_ENV_CONFIG } = useEnv.getState();
    SET_ENV_CONFIG({ ENV_NETWORK_ID: getInitialNetworkId(8888) });
    localStorage.setItem(LOCALSTORAGE_KEYS_MAP.networkId, '12345');
    expect(getNetworkId()).toBe(8888);
    expect(NETWORK_ID).toBe(8888);
    expect(getInitialNetworkId(8888)).toBe(12345);
  });

  test('uses cache before initialization and follows the configured network once set', () => {
    localStorage.setItem(LOCALSTORAGE_KEYS_MAP.networkId, '1');
    expect(getNetworkId()).toBe(1);

    const { SET_ENV_CONFIG } = useEnv.getState();
    SET_ENV_CONFIG({ ENV_NETWORK_ID: 1029 });
    expect(getNetworkId()).toBe(1029);
    expect(NETWORK_ID).toBe(1029);
    SET_ENV_CONFIG({ ENV_NETWORK_ID: '8888' });
    expect(getNetworkId()).toBe(8888);
    expect(NETWORK_ID).toBe(8888);
  });

  test('requires a valid network before use, even if storage is blocked', () => {
    expect(NETWORK_ID).toBeUndefined();
    expect(() => getInitialNetworkId('')).toThrow(
      'Invalid or missing network ID',
    );
    expect(() => getNetworkId()).toThrow('Invalid or missing network ID');
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('no storage');
    });
    expect(getInitialNetworkId('1030')).toBe(1030);
    expect(() => getNetworkId()).toThrow('Invalid or missing network ID');
    useEnv.getState().SET_ENV_CONFIG({ ENV_NETWORK_ID: 1030 });
    expect(getNetworkId()).toBe(1030);
  });
});
