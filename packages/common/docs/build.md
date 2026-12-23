# common 构建与工具升级

在仓库根目录运行 `pnpm --filter @cfxjs/sirius-next-common build`。
[构建脚本](../package.json) 先清理 `dist/`，再用 tsup 构建模块和类型声明，最后用 UnoCSS 生成样式。
`dist/` 下的入口路径和[宿主依赖](../../../docs/ARCHITECTURE.md#发布入口与宿主依赖)都是公共接口的一部分。

## 检查构建产物

[tsup](../tsup.config.ts) 递归扫描 `src/`，跳过 `images/`、`test/`、名称含 `.test.` 的文件和 `.md` 文档。
每个入口生成面向 ES2020 的 ES 模块、源码映射和类型声明。

| 输入                                                        | 构建产物                                                              |
| ----------------------------------------------------------- | --------------------------------------------------------------------- |
| 模块入口，以 `src/utils/sdk.ts` 为例                        | `dist/utils/sdk.js`、`dist/utils/sdk.js.map` 和 `dist/utils/sdk.d.ts` |
| 源码引用的 PNG 和 SVG 文件                                  | 复制到 `dist/` 的图片资源                                             |
| [UnoCSS](../uno.config.ts) 扫描的 `src/components/**/*.tsx` | `dist/uno.css`                                                        |

升级构建工具前后，按相对路径对比公开入口和类型声明清单，核对两个站点的导入路径、样式和图片引用。

## 升级 tsup 和 esbuild

[根目录的 package.json](../../../package.json) 通过 `pnpm.patchedDependencies` 和 `pnpm.overrides`
分别管理补丁和版本覆盖。两项配置都绑定了 tsup 版本，升级时需一起核对。

### tsup 类型声明补丁

多个源码目录共用一份 `tsconfig` 时，重复创建 TypeScript 编译实例可能耗尽内存。
[tsup 8.5.1 补丁](../../../patches/tsup@8.5.1.patch) 修正了类型声明的分组方式。
显式指定的配置命中缓存时，tsup 仍按配置文件所在目录分组，使多个入口复用编译实例。

评估移除补丁时，用 Node.js 默认内存限制试跑未打补丁的版本。
确认类型声明构建完成、[产物清单](#检查构建产物)符合预期，并通过[两个站点的兼容性检查](../../../docs/CROSS_REPO_CONTEXT.md#验证两个站点的兼容性)后，再移除补丁。

### esbuild 版本覆盖

`tsup@8.5.1>esbuild` 固定为 `0.28.2`，用于修复 Windows 开发服务器的文件读取问题（Dependabot #242）。
上游依赖允许使用修复版后，可移除这条覆盖配置并重新安装依赖。
先核对[锁文件](../../../pnpm-lock.yaml)中 tsup 实际使用的 esbuild 版本，
再验证完整构建和[开发监听](../../../README.md#本地开发)能否正常生成模块和样式。

## 查询参数库的浏览器兼容性

`query-string` 随公共包一起构建。[兼容插件](../scripts/query-string-compat.mjs)
用 Babel 转换 Unicode 集合正则表达式，并通过 `core-js-pure` 按需提供
`toSorted`、`replaceAll` 等较新 API。升级依赖后，检查构建产物能否在目标浏览器中加载，
并核对[查询参数的读写行为](../src/utils/request.md#查询参数)。
