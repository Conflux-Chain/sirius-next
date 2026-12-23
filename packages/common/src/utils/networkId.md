# 网络 ID 的读取顺序

站点启动时用 [getInitialNetworkId](./networkId.ts) 选择初始网络。
运行中用同一模块的 `getNetworkId()` 获取当前网络。两者读取配置的顺序不同。

| 调用时机                                       | 优先读取                                                    | 缺失或无效时                                   |
| ---------------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------- |
| 启动时调用 `getInitialNetworkId(envNetworkId)` | [本地缓存](./storageKeys.ts)中的 `CONFLUX_SCAN_NETWORK_ID`  | 使用环境默认值。浏览器禁止访问缓存时也使用该值 |
| 运行时调用 `getNetworkId()`                    | [useEnv](../store/README.md#环境配置) 中的 `ENV_NETWORK_ID` | 尝试读取本地缓存                               |

`parseNetworkId` 统一校验缓存、环境配置和 `/v1/frontend` 返回的网络 ID。
它接受范围为 `1 ≤ ID < 0xffffffff` 的整数或十进制数字字符串。非法值返回 `undefined`。
如果两个来源都没有有效 ID，`getInitialNetworkId` 和 `getNetworkId` 都会抛出
`Invalid or missing network ID`。

## 配置变更何时生效

假设页面启动时已将 `1029` 写入 `useEnv`。即使缓存随后改为 `1`，当前页面调用
`getNetworkId()` 仍返回 `1029`。刷新页面后，`getInitialNetworkId` 才会优先使用缓存中的 `1`。
若要在下次启动时应用 `/v1/frontend` 返回的新网络 ID，先用 `parseNetworkId` 校验，通过后再写入缓存。

直接更新 `useEnv` 后，新的有效 ID 会立即生效。旧导出 [NETWORK_ID](./constants.ts)
也会随状态更新，已标记为弃用。新代码在使用时调用 `getNetworkId()`。

## 哪些操作会读取网络 ID

- [Core 地址转换](./address.ts)将十六进制地址转为 Base32 时读取当前网络 ID。
  ABI 解码对网络的要求见[输入校验](./hooks/useDecodeFunctionData.md#输入校验)。
- 估算 Gas 和模拟合约调用时，SDK 根据当前网络 ID 和 RPC 地址[选择客户端](./sdk.md#rpc-地址与客户端复用)。

回归用例见[网络选择](./networkId.test.ts)和[地址转换](./address.test.ts)。
