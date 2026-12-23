# @cfxjs/sirius-next-i18n

## 0.3.7

### Patch Changes

- 1ad652b: Restore English plurals for Core and EVM counts and durations on i18next 26
  while retaining the i18next 19 keys. Add the missing Simplified Chinese messages
  for profile imports, contract details, approvals, and AA transactions.
- 1ad652b: Require `i18next >=26.3.4 <27` in common to match Core and eSpace.
  Consumers using i18next 19 must upgrade it when updating common.
  Correct Simplified Chinese translations for Core and EVM and follow language
  fallback in charts and CSV verification.

## 0.3.6

### Patch Changes

- d576b41: Add a Radix-based AutoComplete and localized Topic0 event search for Core and eSpace contract logs. Users can select an ABI signature or enter a hash manually before submitting the search.

## 0.3.5

### Patch Changes

- 08e6b08: Add shared components and a hook for browsing Core Space and eSpace contract event logs with range filters, topic filters, and cursor pagination. Add English and Simplified Chinese labels and validation messages for the event log UI.

## 0.3.4

### Patch Changes

- 3aaa56b: Support access and signed authorization lists in EVM simulation and gas estimation, Core access-list and legacy/EIP-1559 fee estimation, and translated URL validation errors.

  Use viem’s high-level EVM gas estimator for access lists, fees, and block context; reserve direct RPC requests for exact authorization-list quantities.

  Support Core gas estimation epoch tags and hex epoch numbers, mapping epoch zero to earliest and rejecting unsupported tags before RPC submission.

## 0.3.3

### Patch Changes

- feat: add other-transaction i18n & update agent doc

## 0.3.2

### Patch Changes

- 3edd5b2: feat: add verified contracts statistics

## 0.3.1

### Patch Changes

- 7e41fe0: feat: encode calldata

## 0.3.0

### Minor Changes

- feat: add simulate trace

## 0.2.15

### Patch Changes

- 445544d: feat: add 7702 list search options i18n

## 0.2.14

### Patch Changes

- f33c9be: fix: beacon proxy i18n

## 0.2.13

### Patch Changes

- 4a020a0: fix: xss

## 0.2.12

### Patch Changes

- 3b91823: feat: add unit test

## 0.2.11

### Patch Changes

- ed41781: feat: aa tx detail

## 0.2.10

### Patch Changes

- 6c1bafd: feat: support nameMap

## 0.2.9

### Patch Changes

- feat: tx trace

## 0.2.8

### Patch Changes

- feat: update hub link

## 0.2.7

### Patch Changes

- feat: token holder filter

## 0.2.6

### Patch Changes

- feat: enhance ace editor

## 0.2.5

### Patch Changes

- feat: support beacon proxy address

## 0.2.4

### Patch Changes

- update i18n

## 0.2.3

### Patch Changes

- feat: update hydra to Coral

## 0.2.2

### Patch Changes

- add similar match i18n

## 0.2.1

### Patch Changes

- add github action for publish

## 0.2.0

### Minor Changes

- eb01671: add github action for publish
