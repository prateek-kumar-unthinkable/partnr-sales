# Style guide

Styles use React Native `StyleSheet`. Spacing values come from named constants, as `AGENTS.md` requires for every meaningful number.

## Layout

- Lay out with flexbox and space children with `gap`, `rowGap` or `columnGap` on the parent.
- Give the parent a `gap` to space its children. Children carry no `margin` toward their siblings, and no spacer `View`s sit between them.
- Keep flex simple: `flexDirection`, `alignItems`, `justifyContent`, `flex: 1` and `gap` cover most layouts. Reach for `flexShrink`, `flexBasis`, a `flex` other than `1`, or a custom `lineHeight` only when a layout needs it, and say why in a comment.

## Icons

- Size an icon with its single `size` prop, never with `width` and `height`.
- Inside a `Button`, set `gap` on the `Button` to space the icon from the label. Give the icon no `margin`.
