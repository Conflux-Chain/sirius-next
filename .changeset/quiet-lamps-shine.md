---
'@cfxjs/sirius-next-common': minor
'@cfxjs/sirius-next-i18n': patch
---

Require `i18next >=26.3.4 <27` in common to match Core and eSpace.
Consumers using i18next 19 must upgrade it when updating common.
Correct Simplified Chinese translations for Core and EVM and follow language
fallback in charts and CSV verification.
