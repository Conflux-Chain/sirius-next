---
'@cfxjs/sirius-next-common': patch
---

Skip ABI requests and decoding for malformed function calldata, including inputs shorter than a four-byte selector. Share validation with useDecodedDataType to hide unavailable decoding views and ABI hints, and fall back when a selected view is no longer available.
