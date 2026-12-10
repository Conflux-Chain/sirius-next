import { expect, test } from 'vitest';
import { getTopicOptions } from './topicOptions';

test('merges event overloads and hashes canonical tuple array signatures', () => {
  const transfer = {
    type: 'event',
    name: 'Transfer',
    inputs: [
      { type: 'address', indexed: true },
      { type: 'address' },
      { type: 'uint256' },
    ],
  };
  const tuple = {
    ...transfer,
    inputs: [
      {
        type: 'tuple[]',
        components: [{ type: 'uint256' }, { type: 'bytes32[]' }],
      },
    ],
  };

  expect(
    getTopicOptions(
      JSON.stringify([
        transfer,
        { ...transfer, name: 'Hidden', anonymous: true },
      ]),
      'invalid JSON',
      [
        null,
        { ...transfer, inputs: [null] },
        { ...transfer, inputs: [{ type: '\ud800' }] },
        transfer,
        { type: 'function' },
        tuple,
      ],
    ),
  ).toEqual([
    {
      label: 'Transfer((uint256,bytes32[])[])',
      value:
        '0x39db7c8a487629045d9941482b58eafdec3b178c3bb08d56876a547c5c8688e0',
    },
    {
      label: 'Transfer(address,address,uint256)',
      value:
        '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef',
    },
  ]);
});
