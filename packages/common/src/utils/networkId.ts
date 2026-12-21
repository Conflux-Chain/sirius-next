import { isValidNetworkId } from '@cfx-kit/dapp-utils/dist/address';
import { getEnvConfig } from '../store';
import { LOCALSTORAGE_KEYS_MAP } from './storageKeys';

export const parseNetworkId = (value: unknown): number | undefined => {
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) {
    value = Number(value);
  }
  if (typeof value !== 'number' || !Number.isSafeInteger(value))
    return undefined;
  // Check the numeric form, which has the same exclusive upper bound as cive.
  return isValidNetworkId(value) ? value : undefined;
};

export const resolveNetworkId = (cached: unknown, fallback: unknown) =>
  parseNetworkId(cached) ?? parseNetworkId(fallback);

const readCachedNetworkId = () => {
  try {
    return localStorage.getItem(LOCALSTORAGE_KEYS_MAP.networkId);
  } catch {
    return null;
  }
};

const requireNetworkId = (id: number | undefined): number => {
  if (id === undefined) throw new Error('Invalid or missing network ID');
  return id;
};

// A deployment can override its default ID through /v1/frontend on the next load.
export const getInitialNetworkId = (envNetworkId: unknown) =>
  requireNetworkId(resolveNetworkId(readCachedNetworkId(), envNetworkId));

// After startup, updating the cache must not switch the running app's network.
export const currentNetworkId = () =>
  parseNetworkId(getEnvConfig()?.ENV_NETWORK_ID) ??
  parseNetworkId(readCachedNetworkId());

export const getNetworkId = () => requireNetworkId(currentNetworkId());
