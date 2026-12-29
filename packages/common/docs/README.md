# `@cfxjs/sirius-next-common` 使用指南

功能说明与主入口源码同名、同目录，例如 `useSimulateTrace.ts` 和 `useSimulateTrace.md`。
共同完成一项功能的 Hook 可以共用一篇说明。整个目录的说明放在该目录的 `README.md` 中。
跨模块的接入指南、协议和构建维护说明放在本目录。

| 开发任务                                             | 参考文档                                                                     |
| ---------------------------------------------------- | ---------------------------------------------------------------------------- |
| 初始化环境配置，更新共享状态和地址缓存               | [Zustand 状态与更新规则](../src/store/README.md)                             |
| 确定启动时和运行中的网络，排查网络切换问题           | [网络 ID 的读取顺序](../src/utils/networkId.md)                              |
| 排查 RPC 和客户端复用问题，估算 Core 与 EVM 的 Gas   | [SDK 客户端与 Gas 估算](../src/utils/sdk.md)                                 |
| 处理查询参数、HTTP 超时、错误通知、缓存和重试        | [请求与错误处理](../src/utils/request.md)                                    |
| 解码函数调用和错误数据，判断 ABI 来源及加载状态      | [函数调用与错误数据的 ABI 解码](../src/utils/hooks/useDecodeFunctionData.md) |
| 模拟 EVM 交易，查看调用树和日志                      | [useSimulateTrace](../src/utils/hooks/useSimulateTrace.md)                   |
| 生成或读取交易模拟分享链接，处理空值和错误提示       | [在 URL 中传递 calldata](../src/utils/calldataUrl.md)                        |
| 用其他语言实现相同的编码规则，验证压缩结果和大小限制 | [calldata 编码协议与测试向量](./encode-calldata-for-url-implementation.md)   |
| 校验 EVM 访问列表和授权列表，定位 URL 参数错误       | [交易列表格式与校验](../src/utils/transactionLists.md)                       |
| 在 eSpace 交易模拟页面传递交易列表，验证授权是否生效 | [交易列表接入与验收](./simulate-transaction-lists.md)                        |
| 排查图表渲染错误，并在两个站点验证开发和生产构建     | [Highcharts 适配器与兼容性验收](../src/components/Charts/README.md)          |
| 核对发布产物，升级 tsup 和 esbuild                   | [构建与工具升级](./build.md)                                                 |

## 接入与升级

- **导入组件和样式**　[发布入口与宿主依赖](../../../docs/ARCHITECTURE.md#发布入口与宿主依赖)介绍导入路径、
  需要由站点提供的依赖和样式加载方式。站点还需提供 `--theme-color-*` 和
  `--theme-monospace-font` CSS 变量（运行 `git grep 'var(--theme-' packages/common` 可查看完整列表）。
- **传入合约参数**　将单行表单的原始值传给 [`formatValuesToArgs`](../src/components/ContractAbi/utils.ts)。
  普通 `string` 参数中，`\n` 表示换行，`\\n` 表示字面量 `\n`。数组和元组按 JSON 规则解析一次。
- **检查版本差异**　按[版本记录](../CHANGELOG.md)核对接口和依赖变化。
- **验证改动**　运行[单元测试](#单元测试)和[站点兼容性检查](../../../docs/CROSS_REPO_CONTEXT.md#验证两个站点的兼容性)。

### 宿主最小初始化示例

宿主在加载业务模块和钱包前，先引入组件样式并初始化共享状态。
示例中的 `defaultNetworkId`（默认网络 ID）、`rpcServer`（RPC 地址）和 `openApiHost`（Open API 地址）由宿主提供。
`translations` 是宿主根据英文资源生成的[翻译键路径映射](../../i18n/README.md#在公共组件中使用翻译)。

```ts
import '@cfxjs/sirius-next-common/dist/uno.css';
import { useEnv, useI18n } from '@cfxjs/sirius-next-common/dist/store/index';
import { getInitialNetworkId } from '@cfxjs/sirius-next-common/dist/utils/networkId';

useEnv.getState().SET_ENV_CONFIG({
  ENV_NETWORK_ID: getInitialNetworkId(defaultNetworkId),
  ENV_RPC_SERVER: rpcServer,
  ENV_OPEN_API_HOST: openApiHost,
});

// 初始化 i18next 后，写入与语言资源对应的键路径映射
useI18n.getState().setTranslations(translations);
```

## 单元测试

在仓库根目录运行以下命令。

| 任务                                 | 命令                                                      |
| ------------------------------------ | --------------------------------------------------------- |
| 运行 `common` 的全部测试             | `pnpm --filter @cfxjs/sirius-next-common exec vitest run` |
| 在本地监听文件变化，自动重跑相关测试 | `pnpm --filter @cfxjs/sirius-next-common test`            |

只运行部分测试时，在 `vitest run` 后追加一个或多个相对于 `packages/common/` 的文件路径。
示例见[请求与订阅测试](../src/utils/request.md#测试)和 [calldata 编解码测试](../src/utils/calldataUrl.md#测试)。

### 测试覆盖率

在仓库根目录运行 `pnpm test:coverage`，可在终端查看 V8 覆盖率摘要。
[Vitest](../vitest.config.ts) 将 HTML 报告和 JSON 摘要写入仓库根目录下的 `coverage/common/`。
