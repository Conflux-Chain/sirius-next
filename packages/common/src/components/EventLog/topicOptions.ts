import { utils } from 'ethers';

export interface TopicOption {
  label: string;
  value: string;
}

export function getTopicOptions(...abis: unknown[]): TopicOption[] {
  const signatures = new Set<string>();
  for (const abi of abis) {
    let entries: unknown;
    try {
      entries = typeof abi === 'string' ? JSON.parse(abi) : abi;
    } catch {
      continue;
    }
    if (!Array.isArray(entries)) continue;
    for (const entry of entries) {
      if (
        entry?.type !== 'event' ||
        entry.anonymous ||
        !Array.isArray(entry.inputs)
      ) {
        continue;
      }
      try {
        signatures.add(utils.EventFragment.from(entry).format());
      } catch {
        // A malformed fragment should not hide the remaining events.
        continue;
      }
    }
  }
  return [...signatures]
    .sort()
    .map(label => ({ label, value: utils.id(label) }));
}
