# @cfxjs/sirius-next-common

## 0.12.0

### Minor Changes

- eff9e8d: Decode `\n` as a line break in single-line `string` arguments passed to `formatValuesToArgs`.
  Enter `\\n` to pass a literal `\n`. Arrays and tuples follow JSON escaping rules.

## 0.11.1

### Patch Changes

- 95a30f0: Render JSON as formatted plain text in `viewJson` to prevent HTML injection and detach the new window from its opener.

## 0.11.0

### Minor Changes

- 1ad652b: Require `i18next >=26.3.4 <27` in common to match Core and eSpace.
  Consumers using i18next 19 must upgrade it when updating common.
  Correct Simplified Chinese translations for Core and EVM and follow language
  fallback in charts and CSV verification.

## 0.10.1

### Patch Changes

- df8aa05: Resolve the network ID before initializing scan clients. Ignore missing or
  invalid cached IDs and use the active network for Core addresses, ABI decoding
  and SDK clients. The legacy `NETWORK_ID` export follows the environment store.

## 0.10.0

### Minor Changes

- da8a0bb: Replace the ZagJS dependency in Tooltip and Popover with Radix primitives and local interaction handling. This removes the vulnerable dependency reported in Dependabot alert #57.

  Use `<Popover asChild>` with a single focusable trigger such as a button or link to keep one tab stop. DecimalsSelect moves focus into its options on keyboard activation and supports keyboard selection of presets. Tooltip now closes after focus and the pointer leave the trigger and its content, including nested tooltips.

  The `positioning` prop now accepts `placement`, `gutter`, `offset`, `overflowPadding`, `flip`, `sameWidth`, and `fitViewport`. Callers using `strategy`, `overlap`, `boundary`, `listeners`, `onComplete`, or `onCleanup` need to remove those options. When passing `open`, update it in `onOpen` and `onClose` to control visibility.

## 0.9.1

### Patch Changes

- 7d8bdea: Remove the unused copyfiles dependency and update the ESLint cache path to
  avoid the vulnerable glob transitive dependency.

## 0.9.0

### Minor Changes

- d576b41: Add a Radix-based AutoComplete and localized Topic0 event search for Core and eSpace contract logs. Users can select an ABI signature or enter a hash manually before submitting the search.

## 0.8.1

### Patch Changes

- 1112ae5: Skip ABI requests and decoding for malformed function calldata, including inputs shorter than a four-byte selector. Share validation with useDecodedDataType to hide unavailable decoding views and ABI hints, and fall back when a selected view is no longer available.

## 0.8.0

### Minor Changes

- 08e6b08: Add shared components and a hook for browsing Core Space and eSpace contract event logs with range filters, topic filters, and cursor pagination. Add English and Simplified Chinese labels and validation messages for the event log UI.

## 0.7.2

### Patch Changes

- f4a306c: Upgrade cive to 0.8.3 to use the patched Zod dependency and restore its ESM and type declaration entry points.

## 0.7.1

### Patch Changes

- 89651af: Fix the contract viewer crashing when a strict ESM consumer loads the CommonJS export of react-ace.

## 0.7.0

### Minor Changes

- d4020c9: Remove the unused CookieTip component, its CookieIcon, and the cookie utility,
  including the incomplete regular expression escaping reported by CodeQL.

  The `dist/components/CookieTip/index`, `dist/components/CookieTip/CookieIcon`,
  and `dist/utils/cookie` entry points are no longer available. Consumers must
  remove any remaining imports before upgrading. The current Core Space and
  eSpace scan sources have no active imports of these modules.

### Patch Changes

- 0c75d71: Update react-use to resolve a cookie attribute injection advisory in its js-cookie dependency.
- 892e4a4: Fix exponential regular expression backtracking in validURL when checking long
  invalid domains, while preserving the existing accepted URL syntax.
- 2203dbd: Require lodash ^4.18.1 and refresh lodash-es to 4.18.1 in the workspace lockfile
  to address template imports code injection and prototype property deletion.
  Scan consumers must also refresh their transitive lodash-es resolution.
- 535f619: Upgrade ethers to 5.8.0 and refresh elliptic to 6.6.1 in the workspace lockfile. Consumers must refresh their SDK transitive dependency; GHSA-848j-6mx2-7j84 remains unresolved.
- fa5de41: Match Google Analytics targets only for confluxscan.org, confluxnetwork.org,
  and their dot-delimited subdomains. Unrelated hosts containing either domain
  name now use the development target. The confluxscan.org family uses the
  production target (including testnet.confluxscan.org), and the
  confluxnetwork.org family uses the test target.
- ec3c1f1: Build the common package with tsup 8.5.1 while preserving its ESM and declaration entry points.
- dc7189d: Upgrade Vite to the 6.4 line and align the UnoCSS toolchain with Vite 6.

## 0.6.1

### Patch Changes

- c6ee602: Fix chart rendering in strict ESM consumers by normalizing the Highcharts React UMD default export while preserving chart refs.

## 0.6.0

### Minor Changes

- 8586b4b: Require Node.js 22 and upgrade query-string to 10.0.0 to remove GHSA-qr28-fpjm-wq7f; replace react-utils with the internal click-away hook.

  Breaking changes: invalid UTF-8 query bytes now decode to U+FFFD, and unsupported
  query values such as objects and Date instances throw TypeError instead of being
  implicitly stringified. Format these values explicitly before passing them to
  common request helpers. Dropdown and Tooltip preserve their existing document
  click, multi-ref, and portal behavior without pulling in WalletConnect.

## 0.5.0

### Minor Changes

- 3aaa56b: Support access and signed authorization lists in EVM simulation and gas estimation, Core access-list and legacy/EIP-1559 fee estimation, and translated URL validation errors.

  Use viem’s high-level EVM gas estimator for access lists, fees, and block context; reserve direct RPC requests for exact authorization-list quantities.

  Support Core gas estimation epoch tags and hex epoch numbers, mapping epoch zero to earliest and rejecting unsupported tags before RPC submission.

## 0.4.1

### Patch Changes

- fa15f5b: Support maxPriorityFeePerGas in simulation parameters. When a priority fee is
  provided without a fee cap or legacy gas price, use the larger of
  22 Gdrip and the priority fee as the fallback cap for simulation.

## 0.4.0

### Minor Changes

- d3a9b0c: Declare React, Router, and i18n runtime packages as peer dependencies and add packed-consumer smoke tests for Core and EVM scan dependency versions.

  Prevent timeout-triggered aborts from emitting a duplicate request error notification and add timeout/abort regression coverage.

  Fix pubsub unsubscription ordering and self-unsubscription behavior without changing its public API.

## 0.3.7

### Patch Changes

- feat: check label valid

## 0.3.6

### Patch Changes

- 3edd5b2: feat: add verified contracts statistics

## 0.3.5

### Patch Changes

- fix: tooltip click event

## 0.3.4

### Patch Changes

- fix: useDecodeFunctionData return abiItem

## 0.3.3

### Patch Changes

- 7e41fe0: feat: encode calldata

## 0.3.2

### Patch Changes

- feat: add ExternalLink icon

## 0.3.1

### Patch Changes

- feat: support no ENV_WALLET_CONFIG env

## 0.3.0

### Minor Changes

- feat: add simulate trace

## 0.2.29

### Patch Changes

- fix: general decode error

## 0.2.28

### Patch Changes

- fix: tooltip ui

## 0.2.27

### Patch Changes

- fix: tree trace table support scroll

## 0.2.26

### Patch Changes

- feat: support error abi

## 0.2.25

### Patch Changes

- 2e5449f: fix nft ipfs gateway

## 0.2.24

### Patch Changes

- 3f92a28: fix: error report

## 0.2.23

### Patch Changes

- 3b91823: feat: add unit test

## 0.2.22

### Patch Changes

- ed41781: feat: aa tx detail

## 0.2.21

### Patch Changes

- 9222b26: fix: transaction action token symbol display

## 0.2.20

### Patch Changes

- 8b39e0e: fix: address nameMap

## 0.2.19

### Patch Changes

- dcfcf2e: fix: verificationName tooltip

## 0.2.18

### Patch Changes

- 6c1bafd: feat: support nameMap

## 0.2.17

### Patch Changes

- 0f39df0: fix: function name

## 0.2.16

### Patch Changes

- e2207e7: fix: proxy address alias

## 0.2.15

### Patch Changes

- 475e973: fix: tx trace ui

## 0.2.14

### Patch Changes

- becb994: fix: tx trace decode error

## 0.2.13

### Patch Changes

- b4779d5: fix: output display error

## 0.2.12

### Patch Changes

- feat: optimize ui

## 0.2.11

### Patch Changes

- feat: tx trace

## 0.2.10

### Patch Changes

- feat: token holder filter

## 0.2.9

### Patch Changes

- fix: search input style

## 0.2.8

### Patch Changes

- fix: focus on input after click next/prev button

## 0.2.7

### Patch Changes

- feat: enhance ace editor

## 0.2.6

### Patch Changes

- feat: optimize DecimalsSelect UI

## 0.2.5

### Patch Changes

- optimize DecimalsSelect UI

## 0.2.4

### Patch Changes

- fix: Popover support 'auto' placement

## 0.2.3

### Patch Changes

- feat: add DecimalsSelect

## 0.2.2

### Patch Changes

- optimize modal

## 0.2.1

### Patch Changes

- add github action for publish

## 0.2.0

### Minor Changes

- eb01671: add github action for publish
