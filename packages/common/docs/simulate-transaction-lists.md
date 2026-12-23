# 在 eSpace 交易模拟页面接入交易列表

EIP-2930 访问列表和 EIP-7702 签名授权列表都是 [SimulateTraceTxParams](../src/utils/hooks/useSimulateTrace.ts) 的可选参数。
接入前，按[交易列表格式](../src/utils/transactionLists.md#交易列表格式)准备数据，
并确认模拟服务和目标节点支持相应的交易类型。

## 在分享链接中传递交易列表

生成 `/simulate-trace` 链接时，将需要传递的列表各写入一次，值为 JSON 数组字符串。
下例中的 `signedAuthorizations` 是已签名的授权列表，只有 `data` 需要使用
[calldata 编码器](../src/utils/calldataUrl.md)。

```ts
import { encodeCalldataForUrl } from '@cfxjs/sirius-next-common/dist/utils/calldataUrl';

const url = new URL('/simulate-trace', window.location.origin);
url.searchParams.set('from', sender);
url.searchParams.set('to', recipient);
url.searchParams.set('data', encodeCalldataForUrl(calldata));
url.searchParams.set('accessList', JSON.stringify(accessList));
url.searchParams.set('authorizationList', JSON.stringify(signedAuthorizations));
```

## 读取链接并发起模拟

1. 在筛选页签参数前，将保留了同名参数的完整查询对象传给
   [parseTransactionListsFromUrl](../src/utils/transactionLists.md#解析-url-参数)，得到 `result`。
2. 当 `result.ok` 为 `false` 时，根据 `result.field` 用当前语言提示哪个列表有误，并禁用模拟。
3. 列表、地址、金额和 [calldata](../src/utils/calldataUrl.md#页面接入约束) 均通过校验后，
   将 `result.lists` 展开到 `tx` 中，传给 [useSimulateTrace](../src/utils/hooks/useSimulateTrace.md#发起模拟)。
   切换页签时，在 URL 中保留两个列表。

页面模拟时的费用上限和估算失败处理见 [Hook 的估算流程](../src/utils/hooks/useSimulateTrace.md#费用与-gas-估算)。
直接调用 SDK 估算 Gas 时，按目标网络查阅 [EVM](../src/utils/sdk.md#evm) 或 [Core Space](../src/utils/sdk.md#core-space) 的参数说明。

## 接入验收

- **公共包**　运行[列表校验](../src/utils/transactionLists.test.ts)、[RPC 序列化](../src/utils/sdk.rpc.test.ts)
  和[估算失败回退](../src/utils/hooks/useSimulateTrace.test.tsx)测试。
- **eSpace 页面**　在交易模拟页面切换 Trace 和 Logs 页签，
  确认两个列表都保留。传入非法列表时，页面应按当前语言提示具体字段错误，并禁用模拟。
- **模拟服务与节点**　连接已部署的 `POST /v1/traceCallView` 接口和目标节点，
  逐条核对授权是否生效，检查 `authMap` 和 ABI 映射。前端只校验数据结构，
  节点还会核对签名和链上 `nonce`。即使模拟成功，节点也可能跳过部分授权。
