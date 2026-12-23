# ESLint 共享配置

`@cfxjs/sirius-next-eslint-config` 是工作区内部使用的私有包，提供两套配置。

| 配置                                   | 运行环境 | 适用场景                                                                             |
| -------------------------------------- | -------- | ------------------------------------------------------------------------------------ |
| [library.js](library.js)               | Node.js  | [仓库根目录](../../.eslintrc.cjs)和 [common](../common/.eslintrc.cjs) 当前使用的配置 |
| [react-internal.js](react-internal.js) | 浏览器   | 由应用负责打包的内部 React 组件库                                                    |

两套配置都继承 `eslint:recommended`、`prettier` 和 `eslint-config-turbo`，
启用 `only-warn` 插件，并将 `React` 和 `JSX` 声明为全局变量。

在 `.eslintrc.cjs` 中使用 `library.js` 时，将
`require.resolve('@cfxjs/sirius-next-eslint-config/library.js')` 加入 `extends` 数组。

[Core Space](../../apps/core/.eslintrc.cjs) 和 [eSpace](../../apps/evm/.eslintrc.cjs)
示例应用各自维护 ESLint 配置。运行检查的命令见[本地开发](../../README.md#本地开发)。
