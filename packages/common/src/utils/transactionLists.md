# EVM 交易列表格式与校验

[transactionLists.ts](./transactionLists.ts) 处理 EIP-2930 访问列表和 EIP-7702 签名授权列表。
直接构造交易时用 `normalizeTransactionLists`，读取分享链接时用 `parseTransactionListsFromUrl`。
两个函数共用同一套字段校验规则。

## 交易列表格式

地址、存储键和数值都使用带小写 `0x` 前缀的十六进制字符串。

| 字段                         | viem 类型              | 要求                                                                                 |
| ---------------------------- | ---------------------- | ------------------------------------------------------------------------------------ |
| 访问列表 `accessList`        | `AccessList`           | 允许空数组。每项包含 20 字节的 `address` 和 `storageKeys` 数组，每个存储键占 32 字节 |
| 授权列表 `authorizationList` | `RpcAuthorizationList` | 至少包含一条已签名的授权，交易本身必须提供 20 字节的目标地址 `to`                    |

除 20 字节的 `address` 外，每条授权还需提供五个数值字段。

| 字段                | 取值范围                           |
| ------------------- | ---------------------------------- |
| `chainId`、`r`、`s` | `uint256`，其中 `chainId` 可以为零 |
| `nonce`             | `uint64`                           |
| `yParity`           | `0x0` 或 `0x1`                     |

数值可以带前导零，但总位数必须符合字段宽度。公共包通过 `bigint` 去除前导零，
保留大整数的精度。列表顺序、重复条目和重复存储键都会保留。

## 校验交易参数

从 `@cfxjs/sirius-next-common/dist/utils/transactionLists` 导入 `normalizeTransactionLists`。
传入 `{ accessList, authorizationList, to }` 后，函数返回包含已提供列表的副本。
`to` 用于校验授权列表，调用方仍需在交易参数中保留目标地址。

[SDK 估算 Gas](./sdk.md#evm) 和[交易模拟](./hooks/useSimulateTrace.md#费用与-gas-估算)
都会在发起 RPC 前校验列表。校验失败时抛出 `TransactionListError`，
可通过 `error.field` 判断出错的是 `accessList` 还是 `authorizationList`。

## 解析 URL 参数

`parseTransactionListsFromUrl(params)` 接收已完成 URL 解码的查询参数对象。
每个列表参数的值应为一个 JSON 数组字符串。遇到同名参数时，将多个值保留为数组，
以便函数识别重复项。带授权列表时，查询参数中还需包含 `to`。

| 输入                                   | 返回结果                                             |
| -------------------------------------- | ---------------------------------------------------- |
| 两个列表都省略                         | `{ ok: true, lists: {} }`                            |
| 提供一个或两个合法列表                 | `{ ok: true, lists }`，其中 `lists` 是规范化后的列表 |
| 参数重复、值为空字符串、格式错误或超长 | `{ ok: false, field }`，`field` 为出错的列表名       |
| 带授权列表但目标地址缺失或无效         | `{ ok: false, field: 'authorizationList' }`          |

单个列表参数经 URL 解码后的长度上限为 `MAX_TRANSACTION_LIST_URL_LENGTH`（128 × 1024 个字符）。
例如，`?accessList=[]` 表示空访问列表，`?accessList=[]&accessList=[]` 会触发重复参数错误。

页面中的链接生成和错误提示见[交易列表接入与验收](../../docs/simulate-transaction-lists.md)。
字段边界、列表顺序和 URL 往返用例见[列表测试](./transactionLists.test.ts)。
