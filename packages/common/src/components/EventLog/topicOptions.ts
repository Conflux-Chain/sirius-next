import { utils } from 'ethers';

export interface TopicOption {
  label: string;
  value: string;
}

export function getTopicOptions(...abis: unknown[]): TopicOption[] {
  const options = new Map<string, TopicOption>();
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
        const label = utils.EventFragment.from(entry).format();
        if (!options.has(label)) {
          options.set(label, { label, value: utils.id(label) });
        }
      } catch {
        // A malformed fragment should not hide the remaining events.
        continue;
      }
    }
  }
  return [...options.keys()].sort().map(label => options.get(label)!);
}
