# Sirius Next 前端架构

## 工作区与依赖方向

[pnpm 工作区](../pnpm-workspace.yaml) 包含 `apps/*` 和 `packages/*`。
Core Space 站点 `sirius` 和 eSpace 站点 `sirius-eth` 在工作区外独立安装[公共包](../README.md#公共包能力)。
图中的实线表示运行时依赖，虚线表示开发和构建时使用的依赖，例如 [ESLint 共享配置](../packages/eslint-config/README.md)。

```mermaid
flowchart TD
  ScanCore["sirius · Core Space"] --> Common["packages/common"]
  ScanEVM["sirius-eth · eSpace"] --> Common
  ScanCore --> I18n["packages/i18n"]
  ScanEVM --> I18n
  Common -. "翻译类型" .-> I18n
  Common -.-> TS["packages/typescript-config"]
  Common -.-> ESLint["packages/eslint-config"]
  I18n -.-> TS
  I18n -.-> ESLint
```

- `common` 在编译时引用 [i18n 的翻译类型](../packages/i18n/README.md#在公共组件中使用翻译)，
  站点在运行时[加载语言资源](../packages/i18n/README.md#站点如何加载文案)。
- `apps/core` 和 `apps/evm` 是目前未接入公共包的 React 18 占位应用，使用 Tailwind CSS 3。
  构建时先运行 TypeScript 类型检查，再由 Vite 打包。

## common 源码结构

以下路径相对于 [packages/common/src](../packages/common/src)。从 [common 使用指南](../packages/common/docs/README.md)
可按开发任务查找源码旁的功能说明和跨模块接入指南。

| 目录或文件                           | 职责                                                                                                                |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| `abis/`、`images/`、`utils/types.ts` | ABI、静态资源和共享类型                                                                                             |
| `utils/`                             | 地址与数值处理、HTTP 请求、RPC、SDK、缓存和通知                                                                     |
| `store/`                             | 环境、翻译键、全局数据、地址缓存、Gas 价格和高亮状态                                                                |
| `utils/hooks/`                       | 组合数据请求与页面状态，处理分页、[ABI 解码](../packages/common/src/utils/hooks/useDecodeFunctionData.md)和交易追踪 |
| `components/`                        | 地址、交易、事件日志、表格、图表和通用组件                                                                          |

```text
站点启动 → 配置网络、语言和全局数据 → 写入 common 的状态库
页面渲染 → 调用公共组件和 Hook → 请求层或 SDK → 后端接口或链上 RPC
```

通用算法尽量写成纯函数。依赖全局状态的工具和组件应在相应数据初始化后使用。

### 环境与状态

站点通过 [Zustand 状态库](../packages/common/src/store/README.md)向公共组件和工具提供环境配置、翻译键和业务数据。
加载业务模块和初始化钱包前，站点先调用 [getInitialNetworkId](../packages/common/src/utils/networkId.md)
确定网络，再将完整的环境配置写入 `useEnv`。
站点还需初始化 i18next，确保公共组件使用的翻译键与加载的语言资源匹配。

### 请求与缓存

数据 Hook 通过 SWR 管理请求状态和缓存键。HTTP 请求层统一处理两个站点的响应格式，
[SDK](../packages/common/src/utils/sdk.md#rpc-地址与客户端复用) 按网络和 Space 访问链上数据。
站点的全局通知组件订阅请求错误事件。
超时、取消、重试和错误传播的规则见[请求与错误处理](../packages/common/src/utils/request.md)。

## Core 与 EVM 的差异

公共代码使用 `space: 'core' | 'evm'` 或链适配器区分两端行为。展示地址、按地址查询数据时，
先统一地址格式，避免混用 Base32、原始十六进制地址和带校验和的地址。

| 功能           | Core                                     | EVM                                                                          |
| -------------- | ---------------------------------------- | ---------------------------------------------------------------------------- |
| 地址           | Base32、内置合约和 `pocket` 系统账户标识 | 十六进制地址及校验和，含带代码的外部账户（EOA）                              |
| 地址组件       | `CoreAddressContainer`                   | `EVMAddressContainer`                                                        |
| SDK            | cive，估算 Gas 和存储抵押                | viem，估算 Gas                                                               |
| 交易行为       | 使用 Core 的格式化规则                   | 使用 EVM 的格式化规则，暂时保留地址键转换                                    |
| 已上链交易追踪 | `useTxTrace`                             | `useTxTrace`，额外处理委托地址                                               |
| 交易模拟       | 尚未支持                                 | [`useSimulateTrace`](../packages/common/src/utils/hooks/useSimulateTrace.md) |

## 公共包构建

[Turborepo](../turbo.json) 按依赖顺序执行构建和静态检查。构建缓存包含 `dist/**`，
`.env.*local` 文件的变化会影响整个工作区的缓存。开发监听持续运行。
监听、测试和覆盖率任务每次都重新执行。环境要求与常用命令见[本地开发](../README.md#本地开发)。

### 发布入口与宿主依赖

宿主通过 `@cfxjs/sirius-next-common/dist/...` 直接导入组件和工具。
tsup 按源码路径生成 ES 模块和类型声明，UnoCSS 单独生成组件样式。
`common` 没有统一导出入口或 `exports` 映射，移动或重命名源文件会影响公开导入路径。
变更前按[仓库检查要求](../AGENTS.md#必须显式验证的变更)验证兼容性。

- **站点提供的依赖**　`react`、`react-dom`、`react-router-dom`、`i18next` 和
  `react-i18next` 在 [package.json](../packages/common/package.json) 中声明为
  `peerDependencies`，构建时列入 `external`。组件和 Hook 由此能读取站点的路由和翻译上下文。
- **随包构建的依赖**　包括部分 UI 库、viem、cive 和 `query-string`。
- **组件样式**　站点需加载 `dist/uno.css` 并提供主题所用的 CSS 变量。

### 构建工具兼容性

多入口构建需要控制生成类型声明时的内存占用，并兼顾 Windows 开发环境和目标浏览器的兼容性。
构建产物、依赖补丁和升级验证步骤见 [common 构建与工具升级](../packages/common/docs/build.md)。

## 测试范围

Turborepo 向各包的测试脚本传入 `--run`。目前只有 `common` 提供包内测试脚本。
[common 的 Vitest 配置](../packages/common/vitest.config.ts)将 `src` 解析到本包源码，
用 jsdom 模拟浏览器环境，用 V8 统计覆盖率。新增包内测试时参见[测试规范](../AGENTS.md#测试规范)。
