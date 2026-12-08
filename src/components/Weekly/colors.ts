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

/**
 * The week's progress, set against the violet used for the habits: a warm
 * yellow, so the week and the things in it read as two different things.
 * Used as is rather than mixed with the text colour, which turns yellow to
 * olive; a deeper gold on the light page, where bright yellow washes out.
 */
export const getWeekProgressColor = (theme: Theme) => (theme.palette.mode === "light" ? "#ca8a04" : "#eab308");
