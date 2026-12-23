# 用 useSimulateTrace 模拟 EVM 交易

在 eSpace 页面用 [useSimulateTrace](./useSimulateTrace.ts) 模拟交易，获取调用树和日志。
需要原始响应时，可直接调用同一模块的 `querySimulateTrace(tx, tag, params)`。
两个入口都只支持 EVM 的 `callTracer`。查询已上链交易的调用树用 [useTxTrace](./useTxTrace.ts)。

## 发起模拟

交易参数 `tx` 必须包含 `space: 'evm'` 和发送方地址 `from`。
从[分享链接](../calldataUrl.md#页面接入约束)进入时，先校验查询参数，再传入解码后的 `data`。
下面的示例在函数组件中调用 Hook，`from`、`to` 和 `data` 均为 `Hex` 类型。

```ts
import { useSimulateTrace } from '@cfxjs/sirius-next-common/dist/utils/hooks/useSimulateTrace';

const { data: trace } = useSimulateTrace({
  tx: { space: 'evm', from, to, data },
});
```

缺少 `tx` 或设置 `disabled: true` 时，Hook 跳过请求。SWR 缓存键由 `tx`、区块标识 `tag`
和追踪配置 `params` 共同决定。

- `tag` 默认为 `latest`，也可以传入 `safe`、`finalized`、`earliest`、`pending` 或十六进制区块号。
- 两个入口默认都追踪嵌套调用（`onlyTopCall: false`）。Hook 还默认开启日志。
  直接调用 `querySimulateTrace` 或自行传入 `params` 时，如需日志，请设置 `tracerConfig.withLog: true`。

```mermaid
sequenceDiagram
  participant Page as eSpace 页面
  participant Hook as useSimulateTrace
  participant Query as querySimulateTrace
  participant SDK as viem 客户端
  participant API as /v1/traceCallView
  Page->>Hook: tx、tag、params
  Hook->>Query: 请求模拟结果
  Query->>Query: 校验交易列表，补齐费用上限
  opt 未提供 gas
    Query->>SDK: estimateGas
    SDK-->>Query: 估算值或错误
  end
  Query->>API: POST debug_traceCall
  API-->>Query: traceCall、地址和方法映射
  Query-->>Hook: 原始响应
  Hook-->>Page: 调用树、调用总数和日志
```

## 费用与 Gas 估算

1. `querySimulateTrace` 先检查 `space` 和[交易列表](../transactionLists.md#交易列表格式)。
   校验失败会在估算和模拟前抛出错误。
2. 显式传入的费用按原值发送。当 `maxFeePerGas` 和 `gasPrice` 都缺失时，
   `maxFeePerGas` 默认为 22 Gdrip。如果 `maxPriorityFeePerGas` 更高，就用它作为上限。
   比较使用 `bigint`，不额外叠加区块基础费。
3. 已提供 `gas` 时直接发起模拟。否则，使用相同的发送方、接收方、金额、调用数据、
   费用、交易列表和区块标识[估算 Gas](../sdk.md#evm)。
   成功时将估算值转为十六进制填入 `gas`。估算失败时省略 `gas`，保留传入的列表继续模拟。

## 读取调用树和日志

收到 `traceCall` 后，示例中的 `trace.list[0]` 是根调用，嵌套调用在各节点的 `calls` 中。
`trace.total` 统计整棵树的节点数。单个节点的执行状态见 `outcome`。

| 场景                 | 如何读取结果                                                                                                                                 |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| 正常执行、回滚或失败 | 无错误时为 `success`，`Reverted` 对应 `reverted`，其他错误对应 `fail`                                                                        |
| 创建合约             | `CREATE` 和 `CREATE2` 的新地址在 `contractCreated`，`to` 为空                                                                                |
| 普通代理             | 首个子调用为委托调用时，父节点写入 `proxy`（含 `implAddress`），子调用标记 `isCallImpl`                                                      |
| `BeaconProxy`        | 前两个子调用依次为静态调用和委托调用时，父节点写入 `proxy`（含 `beaconAddress`、`implAddress`），子调用分别标记 `isCallBeacon`、`isCallImpl` |
| 委托地址与方法名     | 通过 `authMap` 查找委托地址，优先用它查询 `methodMap`。ABI 缺失或解析失败时保留函数选择器                                                    |

自动标记代理调用时，接口返回的 `proxyMap` 必须将父调用的 `to` 标为对应的 `Proxy` 或 `BeaconProxy`，
相关子调用的 `from` 必须与父调用的 `to` 完全一致（区分大小写），且子调用的 `to` 非空。

`trace.logs` 按调用树的遍历顺序汇总。前端填写的 `transactionLogIndex` 仅表示展示顺序。
真实日志索引和排序规则仍需与接口方确认，见[交易与日志待办](../../../../../docs/TODO.md#交易与日志)。

[Hook 测试](./useSimulateTrace.test.tsx)覆盖请求参数、估算失败和调用树格式化。
授权是否生效及 ABI 映射是否正确，需要在[真实站点和节点上验收](../../../docs/simulate-transaction-lists.md#接入验收)。
