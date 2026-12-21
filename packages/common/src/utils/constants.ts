import { useEnv } from '../store';
import { currentNetworkId } from './networkId';
import { LOCALSTORAGE_KEYS_MAP } from './storageKeys';

export { LOCALSTORAGE_KEYS_MAP };

export const apiPrefix = '/v1';

export const CURRENCY_SYMBOLS: { [key: string]: string } = {
  USD: '$',
  CNY: '¥',
  GBP: '£',
  KRW: '₩',
  RUB: '₽',
  EUR: '€',
};

export const getCurrency = () => {
  return localStorage.getItem(LOCALSTORAGE_KEYS_MAP.currency) || 'USD';
};

export const getCurrencySymbol = () => {
  return CURRENCY_SYMBOLS[getCurrency()];
};

/** @deprecated Use getNetworkId() at the point of use. */
export let NETWORK_ID = currentNetworkId();
useEnv.subscribe(() => {
  NETWORK_ID = currentNetworkId();
});

export const COMMON_ERROR_OUTPUT_PREFIX = '0x08c379a0';
export const COMMON_PANIC_OUTPUT_PREFIX = '0x4e487b71';

export const ZERO_ADDRESS_HEX = '0x0000000000000000000000000000000000000000';
