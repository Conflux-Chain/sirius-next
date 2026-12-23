# 文档规范

- **精简** 删除冗余说明，优先用短句、列表、表格或图示。
- **聚焦**
  按内容归档，需求、技术决策和任务安排各归其位。迭代中按文档职责记录，不受讨论阶段影响。
- **目录**
  新规范默认平铺，只有同一主题的多篇文档需要集中管理时才建子目录。
- **去重** 同一信息只维护一处，其他文档用链接引用。
- **同步** 及时更新本仓库职责范围内受变更影响的文档。
  外部系统和独立仓库的动态信息以各自维护的数据为准，按需查阅。单次验证结果记录在对应的 PR 或 Issue 中。
- **索引** 新增、移动或删除文档时更新对应索引。根索引仅收录项目级文档。

# 仓库规范

## 目录结构与模块组织

可复用的 React 组件、Hook、工具函数、ABI 定义、样式与静态资源放在 `packages/common/src`。
共享翻译放在 `packages/i18n`，应用专属代码放在对应应用中。工作区依赖与公开入口见[架构说明](docs/ARCHITECTURE.md)。

## 跨仓库迁移

开展跨仓库工作前先阅读[跨仓库迁移指南](docs/CROSS_REPO_CONTEXT.md)。
除非用户明确要求在站点侧替换导入或修复问题，否则 `sirius` 和 `sirius-eth` 默认只读。
站点页面、路由、Space 专属编排和独立部署保留在各自站点仓库中。

## 编码风格与命名约定

- 使用 TypeScript 和 React，遵循 [Prettier](.prettierrc) 和共享 ESLint 配置，保持 lint 零警告、无未使用的 disable 注释。
- 组件目录和文件使用 PascalCase，Hook 和工具函数使用 camelCase。可行时将样式与静态资源与对应功能就近放置。
- [修改翻译](packages/i18n/README.md)时，同步更新 `cspace/en`、`cspace/zh_cn` 及对应的 `evm/*` 语言文件。缺失翻译键会阻塞评审。

## 测试规范

- 使用 Vitest 和 jsdom。测试文件命名为 `*.test.ts` 或 `*.test.tsx`，放在实现文件旁，用 `describe` 和 `test` 描述行为。
  示例见 [AddressContainer 测试](packages/common/src/components/AddressContainer/utils.test.ts)。
- 每个包含测试的包各自维护 `vitest.config.ts`、`test` 及可选的 `test:coverage` 脚本。
  保持 `src` 别名仅作用于当前包，禁止恢复指向 `packages/common/src` 的根目录别名。
- 解析、格式化、请求和界面改动需补充回归测试。先运行最小范围的相关测试，可行时运行完整工作区测试。
  合并前对受影响的包执行 lint 和 build；跨包改动需运行全工作区 lint 和 build。
  详见[工作区命令](README.md#本地开发)和 [common 测试示例](packages/common/docs/README.md#单元测试)。

## 必须显式验证的变更

| 变更范围                                                                           | 必做检查                                                                                         |
| ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| [`common` 文件](docs/ARCHITECTURE.md#发布入口与宿主依赖)                           | 移动或重命名文件前，核对两个站点的导入路径、类型与样式。                                         |
| [宿主依赖](docs/CROSS_REPO_CONTEXT.md#验证两个站点的兼容性)                        | 调整 `peerDependencies` 范围或将宿主运行时打入产物前，在两个站点验证兼容性。                     |
| [请求与缓存](packages/common/src/utils/request.md)                                 | 补充聚焦的回归测试，覆盖超时与中止通知、pubsub 取消订阅、缓存过期与失败重试，以及 RPC 错误传播。 |
| [环境配置](docs/ARCHITECTURE.md#环境与状态)                                        | 保持[网络选择](packages/common/src/utils/networkId.md)与回退行为不变。                           |
| [SDK](packages/common/src/utils/sdk.md#rpc-地址与客户端复用)                       | 保持按 Space 复用客户端的行为不变。                                                              |
| [状态库](packages/common/src/store/README.md#更新规则)                             | 保持嵌套映射的按键合并行为不变。                                                                 |
| [ABI 解码](packages/common/src/utils/hooks/useDecodeFunctionData.md)               | 验证回退顺序以及加载/错误状态优先级。                                                            |
| [Simulate Trace](packages/common/src/utils/hooks/useSimulateTrace.md)              | 保持交易模拟仅支持 EVM；保留嵌套调用、代理调用、合约创建、回滚与 Gas 估算失败的处理逻辑。        |
| [Trace 日志](packages/common/src/utils/hooks/useSimulateTrace.md#读取调用树和日志) | 禁止按遍历顺序推断真实日志索引。                                                                 |
| [Calldata URL](packages/common/src/utils/calldataUrl.md#页面接入约束)              | 遵守页面接入约束；保留现有编解码器及边界、非法输入、压缩安全与往返测试。                         |

## 提交与 PR 规范

- 提交前将 diff 对照 [README](README.md)、`docs/` 和受影响的包内指南，同步更新本仓库的行为、公开 API、命令、测试基线、架构、迁移策略、风险与待办。
  单次测试数量和覆盖率记录在 PR 或关联的 CI 报告中。
- 公共包有需要发布的改动时，按[发布流程](README.md#发布公共包)补充 changeset。
  提交前检查暂存路径与未暂存改动，再运行[格式化命令](README.md#本地开发)。
  使用聚焦的 Conventional Commit 标题（例如 `feat: support error abi`）。
- 直接提交可评审的 PR（非草稿），写明面向使用方的改动、验证过程、关联 Issue、遗留限制；有可见界面变化时附截图。
- 保持 [Copilot 索引](.github/copilot-instructions.md) 精简。

## 配置与安全

本地密钥只保存在被忽略的 `.env.*.local` 文件中。禁止提交 API Key、私钥或环境专属端点。
