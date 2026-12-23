# calldata 分享链接编码协议

要用其他语言生成与 `encodeCalldataForUrl` 兼容的 `data` 参数，先规范化并校验输入，
再根据数据长度选择编码方式。[TypeScript 参考实现](../src/utils/calldataUrl.ts)使用 Pako 2.0.2。
页面如何处理空值和异常，见[分享链接接入指南](../src/utils/calldataUrl.md)。

## 编码步骤

1. **规范化并校验输入**　省略参数、传入 `undefined` 或空字符串 `''` 时，先将输入转为 `0x`（空字节串）。
   规范化后的输入必须是完整匹配 `^0x(?:[0-9a-fA-F]{2})*$` 的 ASCII 字符串。
   遇到奇数位或非法字符时直接报错，禁止补零或截断。
2. **计算字节数**　用 `(length - 2) / 2` 计算原始长度。超过 `MAX_CALLDATA_BYTES`
   （1 MiB，即 1,048,576 字节）时立即报错。通过检查后，去掉 `0x`，每两位还原一个字节。
   例如，`0x12AB` 对应 `[0x12, 0xab]`。
3. **处理短输入**　原始数据不超过 256 字节时，直接返回小写十六进制字符串，即使压缩后更短。
4. **选择最短结果**　原始数据超过 256 字节时，按下表顺序比较**包含前缀的完整字符串长度**。
   仅当新结果更短（`<`）时才替换，等长时保留先出现的格式。

| 顺序 | 格式      | 编码结果                                        |
| ---- | --------- | ----------------------------------------------- |
| 1    | 十六进制  | `lowercase(input)`，含 `0x`                     |
| 2    | Base64URL | `"b1." + base64url(bytes)`                      |
| 3    | DEFLATE   | `"d1." + base64url(deflateRaw(bytes, level=9))` |

表中的 `bytes` 指第 2 步还原的字节。计算 Base64URL 时，将标准 Base64 的 `+` 和 `/`
分别替换为 `-` 和 `_`，移除末尾所有 `=`。压缩时使用 RFC 1951 定义的原始 DEFLATE 流
（raw DEFLATE），省略 zlib 或 gzip 的头部和尾部校验信息。

## 解码与兼容性

读取链接时，缺失的参数和空字符串按 [`allowEmptyData` 选项](../src/utils/calldataUrl.md#读取分享链接)处理。
其余值按前缀选择格式。256 字节的阈值只影响编码选择，解码时三种格式都可以表示短数据。
已有前缀的含义固定，增加新格式时使用独立的版本化前缀。

- **`0x`**　按编码步骤 1 和 2 检查格式和原始字节数。
- **`b1.`**　Base64URL 解码后得到原始字节，上限为 `MAX_CALLDATA_BYTES`。
- **`d1.`**　Base64URL 解码后得到压缩字节，上限为 `MAX_DEFLATE_BYTES = MAX_CALLDATA_BYTES + 1024`。

### 检查 Base64URL

以对应格式的字节上限为 `N`。去掉前缀后，先检查字符串长度是否超过 `ceil(4 * N / 3)`。
字符串必须匹配 `^[A-Za-z0-9_-]*$`，长度除以 4 的余数不能为 1。
解码后再次检查字节数，再将结果编码为 Base64URL。重新编码的字符串必须与去掉前缀后的输入完全一致。

### 检查压缩流

对 `d1.` 数据按 64 KiB 的输出块流式解压，累计输出超过 `MAX_CALLDATA_BYTES` 时立即终止。
只接受一个完整的压缩流。使用 Pako 时，以下两个条件必须同时满足。

- `onEnd(status)` 已触发且 `status === 0`，表示解压正常结束。
- `inflater.strm.avail_in === 0`，表示流结束后没有多余的输入字节。

成功时返回小写十六进制字符串。超限返回 `too-large`。未知前缀、非法编码、压缩流损坏、
截断或尾部有多余字节均返回 `invalid-format`。解码失败后立即停止，避免误用其他格式解析。

## 不同平台的 raw DEFLATE 配置

| 平台                | 配置                                                                  |
| ------------------- | --------------------------------------------------------------------- |
| JavaScript · Pako   | `deflateRaw(bytes, { level: 9 })`                                     |
| Node.js · zlib      | `deflateRawSync(bytes, { level: 9 })`                                 |
| Python · zlib       | `zlib.compressobj(level=9, wbits=-zlib.MAX_WBITS)`                    |
| Go · compress/flate | `flate.NewWriter(output, flate.BestCompression)`                      |
| Java                | `new Deflater(9, true)`                                               |
| 浏览器              | `new CompressionStream('deflate-raw')` 支持该格式，但无法指定压缩等级 |

## 参考向量

[测试向量文件](../src/utils/test/fixtures/calldataUrlEncoding.json)的 `schemaVersion` 为 `2`。
直接读取 `input`，或按 `generation` 生成输入，然后逐组检查结果。

| 分组                       | 预期结果                                                              |
| -------------------------- | --------------------------------------------------------------------- |
| `exactEncodingVectors`     | 小写十六进制字符串与 `expectedOutput` 完全一致                        |
| `base64ReferenceVectors`   | `b1.` 输出与 `expectedOutput` 完全一致                                |
| `deflateReferenceVectors`  | Pako 2.0.2 输出与 `pakoReferenceOutput` 完全一致                      |
| `invalidInputVectors`      | 拒绝非法输入，TypeScript 编码器抛出 `TypeError`                       |
| `generatedBoundaryVectors` | 256 和 257 字节按规则选择格式，恰好 1 MiB 可往返转换，多 1 字节即拒绝 |

例如，256 个零字节直接以十六进制表示。增加一个零字节后，Pako 输出 `d1.Y2AY4QAA`。
其他实现可能生成不同的压缩字节，解压结果须与原始字节完全一致。
若输入依次为 0 到 255 再加一个 0，同样是 257 字节，编码器应选择 `b1.`。

运行[专项测试](../src/utils/calldataUrl.md#测试)可验证参考向量、异常压缩流和解压上限。
