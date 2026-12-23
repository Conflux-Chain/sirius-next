# ConfluxScan

`sirius-next` 为 ConfluxScan 的 Core Space 和 eSpace 站点提供前端公共包：
组件与工具见 [common 使用指南](packages/common/docs/README.md)，翻译资源见 [i18n 使用指南](packages/i18n/README.md)。
`apps/` 下的两个应用目前是未接入公共包的占位壳子；日常开发公共包时，通过单元测试和[在站点中联调本地包](docs/CROSS_REPO_CONTEXT.md#在站点中联调本地包)验证改动。
开发业务页面时，Core Space 使用 `sirius` 仓库，eSpace 使用 `sirius-eth` 仓库。

## 公共包能力

| 领域       | 已有功能                                                                                           |
| ---------- | -------------------------------------------------------------------------------------------------- |
| 地址与合约 | Core 和 EVM 地址展示、名称映射、代理合约、智能账户和钓鱼地址提示                                   |
| 交易与日志 | 交易行为（Transaction Action）、交易追踪、账户抽象（AA）交易详情和失败原因、合约事件与 Topic0 搜索 |
| 解码与模拟 | 函数输入、输出及错误数据的 ABI 解码，分享链接中的 calldata 编解码、Gas 估算和 EVM 交易模拟         |
| 界面组件   | 表格、图表、弹窗、表单、搜索、文件上传和 CSV 下载                                                  |
| 数据访问   | SWR 数据请求、RPC 和 SDK、ENS、IPFS 网关、合约统计和 Gas 数据                                      |
| 多语言     | Core 和 EVM 的英文、简体中文资源及翻译类型                                                         |

## 项目文档

| 文档                                     | 主要内容                                           |
| ---------------------------------------- | -------------------------------------------------- |
| [架构说明](docs/ARCHITECTURE.md)         | 包之间的依赖、数据流、运行机制和构建方式           |
| [跨仓库迁移](docs/CROSS_REPO_CONTEXT.md) | 迁移策略、模块抽取、站点联调、兼容性检查和交付验收 |
| [开发待办](docs/TODO.md)                 | 任务优先级、验收条件和待确认事项                   |
| [仓库规范](AGENTS.md)                    | 文档、编码、测试和提交要求                         |

## 本地开发

使用 [.nvmrc](.nvmrc) 指定的 Node.js 版本和 [package.json](package.json) 中
`packageManager` 指定的 pnpm 版本。已发布的 `common` 包要求 Node.js 22 或更高版本。
运行 ESLint 时，Node.js 22.x 至少需要 22.13，也可以使用 Node.js 24 或更高版本。

在仓库根目录运行 `pnpm install` 安装依赖。以下命令也在根目录执行。

| 任务                                                                | 命令                       |
| ------------------------------------------------------------------- | -------------------------- |
| 监听 `common` 源码和样式变化，自动重新构建                          | `pnpm dev`                 |
| 按依赖顺序构建 `common`、`i18n` 和 `apps/*`                         | `pnpm build`               |
| 运行各包的 ESLint 检查，有警告即失败                                | `pnpm lint`                |
| 运行一次工作区的全部测试                                            | `pnpm test`                |
| 生成测试覆盖率报告                                                  | `pnpm test:coverage`       |
| 检查公共包与两个站点的兼容性                                        | `pnpm test:consumers`      |
| 格式化已暂存（需先 `git add`）的 JS、TS、TSX、JSON 和 Markdown 文件 | `pnpm format`              |
| 启动 Core Space 占位应用（未接入公共包）                            | `pnpm --filter core start` |
| 启动 eSpace 占位应用（未接入公共包）                                | `pnpm --filter evm start`  |

[持续集成](.github/workflows/test-on-main-merge.yml) 在 Node.js 22 和 24 上运行工作区测试。
按文件运行测试、监听文件变化和查看覆盖率报告的方法见 [common 测试指南](packages/common/docs/README.md#单元测试)。

跨仓库开发时，可按需[核对站点接入情况](docs/CROSS_REPO_CONTEXT.md#核对站点接入情况)、
[联调本地包](docs/CROSS_REPO_CONTEXT.md#在站点中联调本地包)或[验证兼容性](docs/CROSS_REPO_CONTEXT.md#验证两个站点的兼容性)。

## 发布公共包

公共包有需要发布的改动时，运行 `pnpm changeset add`，按提示选择受影响的包和版本变更类型，输入变更摘要。
将命令生成的 `.changeset/<id>.md` 与代码一起提交。摘要写法见[变更说明编写指南](.changeset/README.md)。

推送到 `main` 后，[发布流程](.github/workflows/release.yml) 使用 Node.js 24 构建，
再由 Changesets 创建版本更新 PR 或将新版本发布到 npm。

## 许可证

[MIT](http://opensource.org/licenses/MIT)
