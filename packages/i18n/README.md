# `@cfxjs/sirius-next-i18n` 使用指南

## 选择翻译文件

两个站点共用的文案在 `cspace` 和 `evm/base` 中使用相同的键路径。
修改时同步更新英文（`en`）和简体中文（`zh_cn`）。网络专属文件只需填写与基础文案不同的条目。

| 适用范围                          | 英文                                                  | 简体中文                                                 |
| --------------------------------- | ----------------------------------------------------- | -------------------------------------------------------- |
| Core Space 基础文案               | [cspace/en](./cspace/en/translation.json)             | [cspace/zh_cn](./cspace/zh_cn/translation.json)          |
| Core Space 的 `.net` 站点专用文案 | [英文覆盖文件](./cspace/en/translationForDotNet.json) | [中文覆盖文件](./cspace/zh_cn/translationForDotNet.json) |
| EVM 各网络共用的文案              | [evm/base/en](./evm/base/en/translation.json)         | [evm/base/zh_cn](./evm/base/zh_cn/translation.json)      |
| eSpace 专属文案                   | [evm/espace/en](./evm/espace/en/translation.json)     | [evm/espace/zh_cn](./evm/espace/zh_cn/translation.json)  |
| bSpace 专属文案                   | [evm/bspace/en](./evm/bspace/en/translation.json)     | [evm/bspace/zh_cn](./evm/bspace/zh_cn/translation.json)  |

## 站点如何加载文案

初始化 i18next 时，按站点和网络选择覆盖文案。以下示例使用 `zh-CN` 表示简体中文。

- **Core Space**　默认使用基础文案。启用 `.net` 专属文案时，为 `en-US` 和 `zh-CN` 加载对应的
  `translationForDotNet.json`，缺少的键分别回退到 `en` 和 `zh` 的基础文案。
- **EVM**　先加载 `evm/base`，再按网络合并 `evm/espace` 或 `evm/bspace`。
  同名键以网络专属文案为准。合并后的中文资源缺少某个键时，回退到英文。

图表和 CSV 下载验证码通过 [getDisplayLanguage](../common/src/utils/i18n.ts) 选择显示语言。
优先使用 i18next 的 `resolvedLanguage`，缺失时读取 `language`。以 `zh` 开头时显示中文，其余情况显示英文。

## 在公共组件中使用翻译

[types/index.ts](./types/index.ts) 从 Core 和 EVM 的英文基础资源推导联合类型 `TranslationResource`。
`ConvertedToObjectType` 保留键的层级，将叶子节点的类型设为 `string`。
公共组件需要访问的新键应先在两套基础资源中定义。

初始化时，将英文资源转换成键路径映射，写入 [common 的共享状态](../common/src/store/README.md#更新规则)。
例如，`translations.profile.file.import.address` 的值是 `"profile.file.import.address"`。

在 `common` 的 React 函数组件中，用 `src/store` 的 `useI18n()` 读取映射，
再用 `react-i18next` 的 `useTranslation()` 获取翻译函数 `t`。下例展示地址标签的导入结果。

```ts
const { translations } = useI18n();
const { t } = useTranslation();
const importResult = t(translations.profile.file.import.address, {
  amount: 10,
  updateAmount: 2,
});
```

组件用法见 [CopyButton](../common/src/components/CopyButton/index.tsx)。
在普通函数中，可通过 [getTranslations()](../common/src/store/index.ts) 读取当前键映射。

### 处理单复数

i18next 26 根据数值参数 `count` 选择英文单复数。例如，`t(translations.general.totalRecord, { count: 2, total: 2 })`
会选用 `totalRecord_other`，再用 `total` 替换 `{{total}}`。当 `count` 为 1 时，选用 `totalRecord_one`。
更新这类文案时，同步维护基础键和 `_plural` 键，兼容使用 i18next 19 的旧版本。

## 修改后如何验证

1. 核对中英文的键路径、插值变量和调用参数。地址标签导入示例中，`{{amount}}` 表示新增条数，
   `{{updateAmount}}` 表示更新条数。
2. 在仓库根目录运行 `pnpm --filter @cfxjs/sirius-next-i18n build` 生成类型声明。
   单独核对中文和网络专属文案的完整性。
3. [在站点中联调本地包](../../docs/CROSS_REPO_CONTEXT.md#在站点中联调本地包)，切换中英文检查实际页面。
   确认变量已替换、语言正确。修改专属文案时，分别检查覆盖的键和沿用基础文案的键。
   升级翻译依赖时，核对英文记录数的单复数、图表和 CSV 下载验证码的[显示语言](#站点如何加载文案)。
