import type { Theme } from "@mui/material/styles";

type AccentKey = "warning" | "success" | "info";

/**
 * The weekly page's colours, taken down a notch: the theme's accent mixed
 * with the text colour, so it stays readable on either page but no longer
 * glares — this page is mostly numbers, and a dozen of them in full colour
 * was loud.
 */
export const getSoftColor = (theme: Theme, key: AccentKey, amount = 65) =>
  `color-mix(in srgb, ${theme.palette[key].main} ${amount}%, ${theme.palette.text.primary})`;
