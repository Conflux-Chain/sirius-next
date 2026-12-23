# Highcharts 图表与 React 适配器

[预览图模板](./PreviewChartTemplate.tsx)和[详情图模板](./StockChartTemplate.tsx)
都从 [HighchartsReact.ts](./HighchartsReact.ts) 导入图表组件。
模板通过 `chart.current?.chart` 访问图表实例，在请求开始和结束时分别调用 `showLoading()` 和 `hideLoading()`。

## 排查图表渲染错误

如果开发环境报 `Element type is invalid`，或生产环境出现 React 错误 `#130`，
先检查 `highcharts-react-official` 的默认导入值。这个问题在 3.1.0 和 3.2.1 上都能复现。

`common` 发布的是 ES 模块（ESM），图表组件库提供的是 UMD 构建。
Webpack 加载两种模块时，默认导入的结果取决于模块解析方式。

| 构建环境                                  | 可能得到的值       | 组件位置              |
| ----------------------------------------- | ------------------ | --------------------- |
| Webpack 4 加载 `common` 发布的 `.js` 文件 | React 组件         | 直接使用导入值        |
| Webpack 5 在严格 ESM 模式下加载 UMD 模块  | 包含默认导出的对象 | 对象的 `default` 属性 |

把整个导出对象当作组件传给 React 会触发上述错误。`memo` 和 `forwardRef` 返回的组件也可以是对象，
因此仅用 `typeof` 检查导入值是否为函数会误判。

## 适配器如何保留组件引用

适配器优先取导入值的 `default` 属性，缺少该属性时使用导入值本身。
这样两个模板拿到的都是组件库提供的原始组件，可以继续通过 `ref` 操作图表。
详情图模板还使用适配器导出的 `HighchartsReactRef` 声明引用类型。

## 两个站点的兼容性检查与验收

升级 `common` 或图表依赖时，先用两个站点各自的 Webpack 验证打包产物，再检查实际页面。
React 由站点提供，页面可沿用原有的导入路径、组件属性和 Webpack 规则。

### 运行兼容性检查

先确认两个站点都已安装 Webpack、jsdom、Highcharts 和 `highcharts-react-official`，
再运行[站点兼容性检查](../../../../../docs/CROSS_REPO_CONTEXT.md#验证两个站点的兼容性)。

[图表检查脚本](../../../../../scripts/verify-chart-consumers.mjs)分别在开发和生产模式下构建并渲染打包后的适配器。
为兼容 Node.js 22 及以上版本中的 Webpack 4，检查脚本在启用 `--openssl-legacy-provider` 的子进程中运行。

- **依赖版本**　检查站点顶层的图表组件库。如果已安装的 `common` 解析到另一份组件库，也会单独验证。
- **图表行为**　对 `chart` 和 `stockChart` 两种图表检查 SVG 输出、`ref`、加载状态、CSV 导出和组件卸载，
  并确认数据更新后仍复用原图表实例。

### 站点升级与上线验收

1. 修复版本发布后，在受影响的站点更新 `package.json` 和 `yarn.lock` 中的
   `@cfxjs/sirius-next-common`，重新安装依赖并构建。
2. 分别在开发和生产构建中检查首页的交易数量和账户增长预览图，打开对应的图表详情页。
3. 检查图表首次渲染、加载中和无数据时的显示，切换时间范围并导出 CSV。验证通过后再部署站点。

钱包检测和字体加载警告需单独排查。
