# 在 URL 中传递 calldata

以 eSpace 交易模拟链接 `/simulate-trace` 为例，查询参数 `data` 用于传递合约调用数据（calldata）。
[calldataUrl.ts](./calldataUrl.ts) 负责单个 `data` 值的编解码，页面负责构造链接、校验参数和展示错误。
页面校验顺序和错误提示见[页面接入约束](#页面接入约束)。

## 生成分享链接

将 `encodeCalldataForUrl` 的返回值直接写入 `data`，地址 `to` 和金额 `value` 单独设置。
链接生成后即可分享 `url.href`。

```ts
import { encodeCalldataForUrl } from '@cfxjs/sirius-next-common/dist/utils/calldataUrl';
import type { Hex } from '@cfxjs/sirius-next-common/dist/utils/types';

const calldata: Hex = '0x18160ddd';
const url = new URL('/simulate-trace', window.location.origin);
url.searchParams.set('to', '0x1122334455667788990011223344556677889900');
url.searchParams.set('value', '0x0');
url.searchParams.set('data', encodeCalldataForUrl(calldata));
```

`encodeCalldataForUrl` 接受可选参数 `data?: Hex | ''`。
空值处理、输入格式和大小限制见[编码步骤](../../docs/encode-calldata-for-url-implementation.md#编码步骤)。
格式错误时抛出 `TypeError`，超过大小限制时抛出 `RangeError`。
编码失败时，页面应停止生成链接并提示用户修正输入。

## 读取分享链接

`decodeCalldataFromUrl` 一次只处理一个值。页面应在筛选页签参数前检查 `data` 是否重复。
下例用 `getAll` 读取所有值，遇到 `?data=0x12&data=0x34` 时返回 `invalid-format`。

```ts
import {
  decodeCalldataFromUrl,
  type CalldataDecodeResult,
} from '@cfxjs/sirius-next-common/dist/utils/calldataUrl';

function readCalldata(
  params: URLSearchParams,
  allowEmptyData = true,
): CalldataDecodeResult {
  const values = params.getAll('data');
  if (values.length > 1) return { ok: false, error: 'invalid-format' };
  return decodeCalldataFromUrl(values[0], { allowEmptyData });
}

const result = readCalldata(new URLSearchParams(window.location.search));
```

`allowEmptyData` 控制解码器如何处理缺失的参数和空字符串。`0x` 明确表示空的调用数据，两种模式都接受。

| URL 中的 `data`                   | 默认行为  | `allowEmptyData: false` |
| --------------------------------- | --------- | ----------------------- |
| 缺少参数（`undefined` 或 `null`） | 返回 `0x` | 返回 `missing`          |
| `?data=`                          | 返回 `0x` | 返回 `missing`          |
| `?data=0x`                        | 返回 `0x` | 返回 `0x`               |

## 页面接入约束

1. 按[读取示例](#读取分享链接)检查重复参数并解码 `data`，同时校验地址、金额和[交易列表](../../docs/simulate-transaction-lists.md#在分享链接中传递交易列表)。
2. 读取失败时（`result.ok === false`），根据 `result.error` 提示参数缺失（`missing`）、
   格式错误（`invalid-format`）或数据过大（`too-large`）。此时停止后续处理。
   验收时确认 ABI 请求、Gas 估算和模拟 RPC 的调用次数均为零。
3. 校验通过后，用 `result.data` 中的小写十六进制字符串构造交易参数，
   调用 [useSimulateTrace](./hooks/useSimulateTrace.md) 发起模拟。
   如果页面还要显示函数名和参数，先按 [ABI 输入规则](./hooks/useDecodeFunctionData.md#输入校验)判断是否可以解码。

排查旧链接时，可用 `result.codec` 区分原始格式。`0x`、`b1.`、`d1.` 分别对应
`hex`、`base64url`、`deflate`。解码失败时该字段可能缺失。

## 测试

在仓库根目录运行[编解码测试](./calldataUrl.test.ts)，验证往返转换、旧链接兼容性和异常输入。

```sh
pnpm --filter @cfxjs/sirius-next-common exec vitest run src/utils/calldataUrl.test.ts
```

完整测试和监听模式见 [common 测试命令](../../docs/README.md#单元测试)。
