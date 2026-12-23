# HTTP 请求、缓存与错误通知

[request.ts](./request.ts) 统一处理 Core 的 `code/data` 和 EVM 的 `status/result` 响应。
选择请求入口时，先确认接口使用的主机和路径。

| 入口               | 地址处理                                                                    |
| ------------------ | --------------------------------------------------------------------------- |
| `fetchWithPrefix`  | 给普通相对路径加上 `/v1` 前缀。直接使用 `/stat/` 开头的路径和 HTTP 绝对地址 |
| `fetchWithOpenApi` | 使用 `ENV_OPEN_API_HOST` 拼接路径，缺少该配置时抛出错误                     |

## 查询参数

`simpleGetFetcher` 和 `sendRequestChart` 使用 `query-string` 拼接 URL。
直接传入普通对象或 `Date` 作为参数值会抛出 `TypeError`。请先按接口约定把值转换为字符串。
例如，接口要求 JSON 和 ISO 8601 时间时，分别使用 `JSON.stringify(filters)` 和 `date.toISOString()`。

[useSearchParams](./hooks/useSearchParams.ts) 解析 URL 时，会将非法 UTF-8 字节
（例如 `?q=%FF` 中的 `%FF`）解码为替换字符 `U+FFFD`。升级说明见 [common 0.6.0](../../CHANGELOG.md#060)。

## 超时与错误通知

内部的 `fetchWithAbort` 默认在 60 秒后超时。普通请求失败时，`publishRequestError`
将错误发送给站点的全局通知组件。设置 `showErrorMessage: false` 可关闭通知。

| 失败原因                       | 普通请求抛出的错误 | 通知码  |
| ------------------------------ | ------------------ | ------- |
| 超时                           | `Request timeout`  | `20002` |
| 底层 `fetch` 抛出 `AbortError` | `Fetch aborted`    | `20003` |
| 网络异常                       | `Network error`    | `20004` |

超时触发的中止只发送一次 `20002` 通知。HEAD 请求失败时返回 `Response`，
超时状态码为 `408`，其他失败为 `599`。调用方应检查返回的状态码。

### 外部取消信号

`fetchWithAbort` 使用内部 `AbortController` 处理超时，会覆盖调用方传入的 `signal`。
公共包导出的 `fetch` 只返回 Promise。因此，即使调用方执行了 `controller.abort()`，
通过 `fetchWithPrefix` 或 `fetchWithOpenApi` 发出的请求仍会继续。
连续搜索时，页面应在更新结果前确认响应属于最近一次查询。

## 缓存与重试

[fetchWithCache](./cache.ts) 默认用请求参数生成缓存键，可以通过 `key` 添加前缀，
或通过 `generateKey` 自定义缓存键。指定 `maxAge` 后，超出有效期的条目会在下次读取时清除。
相同请求可以复用进行中的 Promise。请求失败后清除该条目，调用方收到原始错误，下次请求可以重试。

## 事件订阅与 RPC 错误

- [pubsub](./pubsub.ts) 用共享的 `Map<EventName, Set<Subscription>>` 管理订阅，
  事件名可以与原型属性同名。发布时遍历订阅快照，逐个检查订阅是否仍然有效。
  回调可以取消自身，后续有效回调仍会执行。重复订阅可分别取消，多次取消同一订阅只生效一次。
- [rpcRequest](./rpcRequest.ts) 将 `namespace_method` 映射到 `window.CFX[namespace][method]`。
  方法缺失或调用抛出 `Error` 时，先发送 RPC 错误通知，再向调用方抛出原始错误。

## 测试

在仓库根目录运行[请求](./request.test.ts)和[事件订阅](./pubsub.test.ts)测试，
检查超时和底层 `fetch` 抛出 `AbortError` 时的通知次数，以及取消订阅后其他回调的执行情况。

```sh
pnpm --filter @cfxjs/sirius-next-common exec vitest run src/utils/request.test.ts src/utils/pubsub.test.ts
```

缓存过期、失败重试和 RPC 错误传播的用例见[缓存测试](./cache.test.ts)和 [RPC 测试](./rpcRequest.test.ts)。
