---
'@cfxjs/sirius-next-common': patch
---

Resolve the network ID before initializing scan clients. Ignore missing or
invalid cached IDs and use the active network for Core addresses, ABI decoding
and SDK clients. The legacy `NETWORK_ID` export follows the environment store.
