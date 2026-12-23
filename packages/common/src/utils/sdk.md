# SDK 客户端与 Gas 估算

[sdk.ts](./sdk.ts) 中的 `estimateGas` 和 `simulateContract` 共用客户端。
Core 使用 cive，EVM 使用 viem。调用前，站点需先写入[环境配置](../store/README.md#环境配置)。

## RPC 地址与客户端复用

每次调用时，`getPublicClient(space)` 先通过 [getNetworkId()](./networkId.md) 读取当前网络 ID，
再从环境配置中选择 RPC 地址。

- 已配置 `ENV_WALLET_CONFIG` 时，使用其中的 `rpcUrls` 列表。
- 省略钱包配置时，使用 `ENV_RPC_SERVER` 作为唯一的 RPC 地址。

Core 和 EVM 各缓存一个客户端。同一 Space 内，网络 ID 和 RPC 地址列表都相同时复用已有实例。
网络 ID、地址或地址顺序发生变化时，下次调用会重建该 Space 的客户端。

例如，修改 `ENV_RPC_SERVER` 后请求仍发往旧节点时，先检查 `ENV_WALLET_CONFIG.rpcUrls`
是否仍指向旧地址。

## 用 SDK 估算 Gas

`estimateGas` 返回 `Promise<bigint>`。用 `space` 选择网络类型，两端支持的区块参数和交易列表有所不同。

### 交易参数与费用

- 用 `account` 指定发送方，`to` 指定接收方，`data` 传入调用数据，`value` 传入转账金额。
- `gasPrice`、`maxFeePerGas` 和 `maxPriorityFeePerGas` 接受十进制或十六进制字符串。
  SDK 用 `bigint` 转换费用，保留显式传入的零值，跳过未提供的字段。
- 直接调用 `estimateGas` 时省略 `gas`。模拟时如何指定 `gas`、补齐费用上限或处理估算失败，
  见 [useSimulateTrace 的费用与 Gas 估算](./hooks/useSimulateTrace.md#费用与-gas-估算)。

### EVM

设为 `space: 'evm'` 时，地址使用十六进制。SDK 先[校验交易列表](./transactionLists.md#交易列表格式)，
再根据是否传入 `authorizationList` 选择调用方式。

- **省略授权列表**　即使提供了 `accessList`，SDK 仍调用 viem 的 `estimateGas`。
  区块标签传给 `blockTag`，十六进制区块号转为 `bigint` 后传给 `blockNumber`，包括区块 0。
  viem 检查费用上限是否过大、优先费是否超过非零上限。混用传统费用和 EIP-1559 费用时由节点校验。
- **提供授权列表**　SDK 通过 `client.request` 直接调用 `eth_estimateGas`，由节点校验费用。
  `tag` 原样传给节点，省略时使用 `latest`。授权中的数值保留十六进制格式，避免较大的 `nonce` 丢失精度。

### Core Space

设为 `space: 'core'` 时，SDK 通过 cive 调用 `cfx_estimateGasAndCollateral`，取返回值中的 `gasLimit`。
交易和访问列表中的地址都使用 Base32。节点负责校验费用组合。
TypeScript 类型禁止传入 `authorizationList`，运行时也会在发送 RPC 前拒绝该字段。

下例在最近已确认的 epoch 上估算 Gas，`coreAddress` 为目标地址，`calldata` 为调用数据。

```ts
import { estimateGas } from '@cfxjs/sirius-next-common/dist/utils/sdk';

await estimateGas({
  space: 'core',
  to: coreAddress,
  data: calldata,
  maxFeePerGas: '2000000000',
  tag: 'latest_confirmed',
});
```

`CoreEstimateGasTag` 支持以下取值，历史状态是否可用取决于节点。

| `tag`                                                                       | 传给 cive 的参数                                                         |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `latest_state`（默认）、`latest_confirmed`、`latest_checkpoint`、`earliest` | 使用对应的 `epochTag`                                                    |
| 非零十六进制 epoch 编号                                                     | 转成 `bigint`，传给 `epochNumber`                                        |
| `0x0`、`0x00` 等零值                                                        | 使用 `epochTag: 'earliest'`，因为 cive 会将 `epochNumber: 0n` 视为未传值 |

格式错误的编号和其他标签（如 `latest_mined`、`latest_finalized`、`latest`、`safe`、`pending`）
都会在发送 RPC 前被拒绝。

回归用例见[客户端调用测试](./sdk.client.test.ts)和 [RPC 参数序列化测试](./sdk.rpc.test.ts)。
