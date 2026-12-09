import { getEnvConfig } from '../store';
import lodash from 'lodash';
/**
 * Local storage keys shared by the scan consumers.
 *
 * @todo [待确认] 检查 `setNFTCacheInfo` 是否仍需要独立、稳定且包含必要网络
 *   维度的 cache key；检查 `GlobalTip` 遗留注释是否仍对应现行通知需求。确认
 *   前不要改变现有 key，避免影响 Core/EVM 用户的本地数据。
 *
 * @export
 * @enum {number}
 */
export enum LOCALSTORAGE_KEYS_MAP {
  reqProjectConfigMD5 = 'CONFLUX_SCAN_REQ_PROJECT_CONFIG_MD5',
  networkId = 'CONFLUX_SCAN_NETWORK_ID',
  contracts = 'CONFLUX_SCAN_CONTRACTS',
  contractNameTag = 'CONFLUX_SCAN_CONTRACT_NAME_TAG',
  currency = 'CONFLUX_SCAN_LOCALSTORAGE_KEY_CURRENCY',
  ageFormat = 'CONFLUX_SCAN_TABLE_AGE_FORMAT',
  cookieAgreed = 'CONFLUXSCAN_COOKIE_AGREED',
  txnRecords = 'CONFLUXSCAN_TXN_RECORDS',
  fccfxNotice = 'CONFLUX_SCAN_FCCFX_NOTICE',
  addressLabel = 'CONFLUX_SCAN_ADDRESS_LABELS',
  txPrivateNote = 'CONFLUX_SCAN_TX_PRIVATE_NOTES',
  hideInDotNet = 'CONFLUX_SCAN_HIDE_IN_DOT_NET',
  apis = 'CONFLUX_SCAN_APIS',
}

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

export const NETWORK_ID = (() => {
  const ENV_CONFIG = getEnvConfig();
  let networkId = ENV_CONFIG.ENV_NETWORK_ID;
  const cacheNetworkId = Number(
    localStorage.getItem(LOCALSTORAGE_KEYS_MAP.networkId),
  );

  if (lodash.isFinite(cacheNetworkId)) {
    networkId = Number(cacheNetworkId);
  }
  return networkId;
})();

export const COMMON_ERROR_OUTPUT_PREFIX = '0x08c379a0';
export const COMMON_PANIC_OUTPUT_PREFIX = '0x4e487b71';

export const ZERO_ADDRESS_HEX = '0x0000000000000000000000000000000000000000';

export const SIGNATURE_TYPE_MAP = {
  '0x1': 'ML-DSA-44 (Dilithium)',
  '0x2': 'FN-DSA-512 (Falcon-512)',
  '0x3': 'SLH-DSA-SHA2-128s (SPHINCS+)',
  '0x4': 'LMS (Leighton-Micali)',
};
