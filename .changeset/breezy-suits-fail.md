---
'@cfxjs/sirius-next-common': minor
---

Replace the ZagJS dependency in Tooltip and Popover with Radix primitives and local interaction handling. This removes the vulnerable dependency reported in Dependabot alert #57.

Use `<Popover asChild>` with a single focusable trigger such as a button or link to keep one tab stop. DecimalsSelect moves focus into its options on keyboard activation and supports keyboard selection of presets. Tooltip now closes after focus and the pointer leave the trigger and its content, including nested tooltips.

The `positioning` prop now accepts `placement`, `gutter`, `offset`, `overflowPadding`, `flip`, `sameWidth`, and `fitViewport`. Callers using `strategy`, `overlap`, `boundary`, `listeners`, `onComplete`, or `onCleanup` need to remove those options. When passing `open`, update it in `onOpen` and `onClose` to control visibility.
