# 迁移与维护待办

本页跟踪 `sirius-next` 的开发和维护任务。标为**待确认**的事项由负责人确认后排期，
标为**建议**的任务供后续安排时参考。跨仓库任务的验收与跟进见[交付验收](./CROSS_REPO_CONTEXT.md#交付验收)。

## P0 确定下一批迁移模块

- [ ] **待确认** 按[迁移策略](./CROSS_REPO_CONTEXT.md#迁移策略)整理候选模块，
      结合现有测试、线上影响和回归风险确定迁移顺序。
- [ ] **待确认** 为入选模块指定负责人和验收人，明确[迁移范围](./CROSS_REPO_CONTEXT.md#确认迁移范围)、
      依赖、旧数据兼容方案和可执行的验收标准。

## P1 抽取公共模块并验证兼容性（建议）

- [ ] 按[抽取流程](./CROSS_REPO_CONTEXT.md#抽取公共实现)实现入选模块，通过包内回归测试和两个站点的兼容性检查。
- [ ] 补充严格校验 `peerDependencies` 的安装测试。验证版本在声明范围内时安装成功，
      超出范围时按预期失败。[现有检查脚本](../scripts/verify-common-consumers.mjs)使用的是已安装的依赖。
- [ ] 让公共请求层支持[外部取消信号](../packages/common/src/utils/request.md#外部取消信号)。
      在[请求测试](../packages/common/src/utils/request.test.ts)中覆盖请求前取消、请求中取消以及取消与超时同时触发的情况。
      确认底层请求及时中止，错误通知按配置只发送一次。

## P2 源码与集成回归

先根据调用页面、接口约定和产品需求确认预期行为。

### 交易与日志

- [ ] 为 [Simulate Trace](../packages/common/src/utils/hooks/useSimulateTrace.ts) 补充真实调用样本。
      参考[交易列表验收](../packages/common/docs/simulate-transaction-lists.md#接入验收)，验证 `authMap` 和 ABI 映射。
      采用真实日志索引前，确认接口字段、嵌套调用的全局顺序、索引缺失时的处理方式和相同索引下的稳定排序。
- [ ] 检查 [EVM 交易行为组件](../packages/common/src/components/TransactionAction/evmTransactionAction.tsx)
      使用的各网络接口、缓存和旧响应。确认所有地址键均为十六进制后，再移除 `convertMapKeysToHex`。

### 数值、界面与存储

- [ ] 确认 `formatNumber` 应如何舍入，恢复或重写
      [precision 测试](../packages/common/src/utils/index.test.ts)，据此判断是否需要修改实现。
- [ ] 收集 Core 和 EVM 的实际输入样本，分别评估 [formatNumber](../packages/common/src/utils/index.ts)
      的舍入模式、整数位精度和负数格式。
- [ ] 为 [isSafeNumberOrNumericStringInput](../packages/common/src/utils/index.ts)
      补充非负十进制输入测试。与表单开发者确认是否支持负数、科学计数法，以及如何配置。
- [ ] 评估 [Text](../packages/common/src/components/Text/index.tsx) 在移动端按文本实际宽度调整提示框的方案。
      在不同语言和窄屏下检查单词能否完整显示。
- [ ] 修复 [Dropdown](../packages/common/src/components/Dropdown/index.tsx) 在 React 18
      `createRoot` 下打开后立即关闭的问题。回归测试覆盖 `createRoot` 和 `ReactDOM.render` 两种挂载方式。
- [ ] 核对[本地存储约定](../packages/common/src/utils/storageKeys.ts)，确认 `setNFTCacheInfo`
      的缓存键是否区分网络、`GlobalTip` 注释是否仍适用。兼容已有数据，按结论清理过时注释或补充验收条件。
- [ ] 评估将 Portal 地址绑定到 [GA userId](../packages/common/src/utils/ga.ts) 的需求。
      实现前确认产品目的、用户同意和隐私要求，以及切换地址和断开连接时的处理方式。

## 待确认事项

- 整体迁移页面与部署的启动条件、范围、里程碑和完成标准。
- 新应用的路由、状态管理、环境初始化、认证、钱包和部署方案。
- 示例应用接入公共包的模板设计，包括[组件样式和主题变量](./ARCHITECTURE.md#发布入口与宿主依赖)的配置方式。
- 应用初始化顺序的验证方法和页面端到端测试的覆盖范围。
- [中英文翻译资源](../packages/i18n/README.md#修改后如何验证)的键路径和插值变量一致性测试方案。
- Core Space 的交易模拟需求、其他追踪器（tracer）的支持范围和接口约定。
- 各项维护任务的负责人、优先级和验收人。

新增任务时注明状态，附上相关源码、文档、Issue 或决策记录。源码中的 TODO 和历史任务
先逐项核实、合并重复项。完成后移除对应条目。
