# common 的共享状态

[store/index.ts](./index.ts) 用 Zustand 管理站点配置、业务数据和缓存。
字段类型见 [types.ts](./types.ts)。写入数据前，按[更新规则](#更新规则)确认需要传完整数据还是新增条目。

## 环境配置

站点按[启动顺序](../../../../docs/ARCHITECTURE.md#环境与状态)调用
`useEnv.getState().SET_ENV_CONFIG(env)`。环境配置目前使用 `any`，调用方需要提供以下字段。

| 字段                        | 用途                                                                              |
| --------------------------- | --------------------------------------------------------------------------------- |
| `ENV_NETWORK_ID`            | [启动时选定的网络 ID](../utils/networkId.md)，用于地址转换和 SDK 调用             |
| `ENV_RPC_SERVER`            | 默认 RPC 地址                                                                     |
| `ENV_OPEN_API_HOST`         | [Open API 请求](../utils/request.md)使用的主机地址                                |
| `ENV_WALLET_CONFIG`（可选） | 钱包和链配置，RPC 地址的选择见 [SDK 客户端](../utils/sdk.md#rpc-地址与客户端复用) |

`SET_ENV_CONFIG` 会整体替换配置。只修改 Open API 主机时，先用 `getEnvConfig()` 读取当前值，
再展开原配置，保留网络和 RPC 等字段。

```ts
import {
  getEnvConfig,
  useEnv,
} from '@cfxjs/sirius-next-common/dist/store/index';

function setOpenApiHost(host: string) {
  useEnv
    .getState()
    .SET_ENV_CONFIG({ ...getEnvConfig(), ENV_OPEN_API_HOST: host });
}
```

## 更新规则

各 Store 更新数据时都会保留自身的更新函数。

| Store                  | 更新函数                              | 写入方式                                                         |
| ---------------------- | ------------------------------------- | ---------------------------------------------------------------- |
| `useEnv`               | `SET_ENV_CONFIG`                      | 整体替换 `ENV_CONFIG`                                            |
| `useI18n`              | `setTranslations`                     | 整体替换翻译键映射 `translations`，可用 `getTranslations()` 读取 |
| `useGlobalData`        | `setGlobalData`                       | 整体替换 `globalData`                                            |
| `useGasPrice`          | `setGasPrice`                         | 整体替换 `gasPriceData`                                          |
| `useENSStore`          | `setENS`                              | 按键合并到 `ens`                                                 |
| `useNametagCacheStore` | `setNametagCache`、`setContractCache` | 分别按键合并到 `nametagCache` 和 `contractCache`                 |
| `useHighlightStore`    | `setHighlight(scope, value)`          | 同时写入 `scope` 和 `value`，省略的参数会写为 `undefined`        |

按键合并时，其他键的值会保留，同一个键下的条目会被整体替换。
例如，更新一个地址的合约信息时，要传入该地址需要保留的全部字段。

[状态库测试](./index.test.ts)覆盖环境配置更新、ENS 新增条目和两个独立缓存的合并行为。
