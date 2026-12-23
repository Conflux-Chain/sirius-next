# 函数调用与错误数据的 ABI 解码

[useDecodeFunctionData](./useDecodeFunctionData.ts) 解码函数输入和返回值，
[useDecodeFunctionError](./useDecodeFunctionError.ts) 解码交易回滚时的错误数据。
两个 Hook 都返回 `[解码结果, 是否正在加载]`。页面用法见[调用详情](../../components/TransactionTrace/TraceDetail.tsx)
和[错误详情](../../components/OutputData/ErrorDecode.tsx)。

## 输入校验

函数输入必须以小写 `0x` 开头，至少包含 4 字节的函数选择器，后续十六进制数字必须成对出现。
[isFunctionCalldata](../isFunctionCalldata.ts) 只检查字节格式。仅含选择器的 `0x18160ddd`
和带完整尾随字节的输入都能通过检查，参数是否合法由 ABI 解码器判断。

- 函数输入为空或格式错误时，返回 `[{}, false]`，跳过 ABI 请求和解码，忽略旧的缓存结果和加载状态。
- `errorData` 缺失或为 `0x` 时，错误解码返回 `[null, false]`。

网络初始化前，Core 的 [ABI 解码器](../cive-plugins.ts) 可以解码不含地址的参数、返回值和
`Error(string)`。只有实际转换参数、返回值或自定义错误中的地址时，才需要有效的[网络 ID](../networkId.md)。

## ABI 来源与优先级

多个来源都能解码时，按下表从左到右选择第一个成功结果。

| 数据     | 结果优先级                                                                          |
| -------- | ----------------------------------------------------------------------------------- |
| 函数调用 | 外部传入的 ABI → 实现合约 → 目标合约 → 唯一匹配的方法 ABI                           |
| 错误数据 | 标准 `Error` 或 `Panic` → 外部传入的 ABI → 实现合约 → 目标合约 → 唯一匹配的错误 ABI |

传入非空的 `abi` 后，Hook 会跳过合约 ABI 请求。命中标准错误前缀时，错误解码也会跳过合约查询。
对于代理合约，优先使用显式传入的 `implementation`，否则从目标合约详情读取实现地址。

目标合约和实现合约的 ABI 查询结束后，如果两者都没能解码，可以按选择器查找 ABI。
两种查询默认关闭，且只在结果唯一时使用该 ABI。

- 开启 `supportMethodAbi` 后，输入格式有效且外部 ABI 为空时，按选择器[查询方法](./useMethodAbi.ts)。
  用该方法解码成功后，结果带有 `similarWarning: true`。
- 开启 `supportErrorAbi` 后，使用 `errorData` 中的错误选择器[查询自定义错误](./useAbiItemById.ts)。
  即使传入了外部 ABI，也可能发起查询。

## 加载状态与失败原因

1. 已有成功结果时，返回该结果和对应来源的加载状态。其他来源仍在加载时，页面也能展示已解码的数据。
2. 暂无成功结果且仍有请求在进行时，函数解码返回 `[{}, true]`，错误解码返回 `[null, true]`。
3. 请求全部结束后，`noAbi` 表示没有可用的 ABI，`failed` 表示尝试解码后失败。
   错误解码无法识别错误名时返回 `errorName: 'unknown'`。

## 选择输入数据视图

[useDecodedDataType](./useDecodedDataType.ts) 根据当前输入决定可选视图。
缺少 `to` 或创建合约时只展示原始数据，其他情况还可查看 UTF-8。

- 格式校验失败时，隐藏通用解码、ABI 视图和相关提示，即使上一次解码成功也按当前输入判断。
- 格式有效且去掉选择器后剩余字节数为 32 的倍数时，可使用通用解码。
  成功解出 `decodedParams` 后，还可选择 JSON 和优化解码视图。
- 已选视图失效时，自动切回当前输入的默认视图。

回归用例见[函数解码](./useDecodeFunctionData.test.tsx)、[错误解码](./useDecodeFunctionError.test.tsx)、
[视图切换](./useDecodedDataType.test.tsx)和 [Core 地址解码](../sdk.test.ts)。
