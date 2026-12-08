import { Box, Card, LinearProgress, Tooltip, Typography } from "@mui/material";
import { alpha, type Theme } from "@mui/material/styles";
import dayjs from "dayjs";
import type { Todo } from "../../types/todo";
import { getWeekDays, getWeekTotals } from "../../utils/weekly";
import { getSoftColor, getWeekProgressColor } from "./colors";

type Props = {
  todos: Todo[];
  daysLeft: number;
};

// Monday first, to match the week the counts run on.
const DAY_INITIALS = ["M", "T", "W", "T", "F", "S", "S"];

/**
 * Where the week stands, before the things it is made of.
 *
 * Two readings of the same week, one on top of the other: the card itself is
 * the seven days, tinted where something was counted, and the bar across it
 * is how much of what was asked for is done. The first says how the week has
 * been spread — five things on Sunday is not the same week as one a day — and
 * the second says how much is left.
 */
export const WeeklyTotalsCard: React.FC<Props> = ({ todos, daysLeft }) => {
  const totals = getWeekTotals(todos);
  const weekDays = getWeekDays(todos);
  // Yellow while the week is under way, against the violet of the habits
  // below; green once it is done.
  const getColor = (theme: Theme) =>
    totals.isDone ? getSoftColor(theme, "success") : getWeekProgressColor(theme);
  const getBase = (theme: Theme) =>
    totals.isDone ? theme.palette.success.main : getWeekProgressColor(theme);

  return (
    // The week on the left and what it adds up to on the right, side by side
    // rather than one over the other: the text never sits on a day, so Sunday's
    // stretch of the bar shows like the rest. A phone puts the text underneath.
    <Card sx={{ display: "flex", flexWrap: "wrap" }}>
      <Box
        sx={{
          position: "relative",
          overflow: "hidden",
          flex: "1 1 280px",
          px: 1.5,
          py: 0.75,
          display: "flex",
          flexDirection: "column",
          gap: 0.5,
        }}
      >
        <Box aria-hidden sx={{ position: "absolute", inset: 0, display: "flex", pointerEvents: "none" }}>
          {weekDays.map((day, index) => (
            <Box
              key={day.dayStart}
              sx={{
                flex: 1,
                borderRight: index === weekDays.length - 1 ? 0 : 1,
                borderColor: "divider",
                // A light wash, so a column of it does not shout.
                bgcolor: (theme) => (day.done > 0 ? alpha(getBase(theme), 0.08) : "transparent"),
                // Today is where the week actually is, so it is marked whether or
                // not anything has happened on it yet.
                boxShadow: (theme) => (day.isToday ? `inset 0 -2px 0 ${getColor(theme)}` : "none"),
              }}
            />
          ))}
        </Box>

        <Box sx={{ position: "relative", display: "flex", alignItems: "center" }}>
          {weekDays.map((day, index) => (
            <Box key={day.dayStart} sx={{ flex: 1, minWidth: 0, display: "flex", justifyContent: "center" }}>
              <Tooltip
                title={`${dayjs(day.dayStart).format("ddd D MMM")} — ${day.done || "nothing"}${day.done ? " counted" : ""}`}
              >
                <Typography
                  variant="caption"
                  color={day.isToday ? undefined : day.done > 0 ? "text.primary" : "text.disabled"}
                  sx={{
                    fontWeight: day.isToday ? 700 : undefined,
                    lineHeight: 1.4,
                    ...(day.isToday && { color: getColor }),
                  }}
                >
                  {DAY_INITIALS[index]}
                </Typography>
              </Tooltip>
            </Box>
          ))}
        </Box>

        <LinearProgress
          variant="determinate"
          aria-label="This week"
          value={Math.min(100, (totals.done / Math.max(totals.target, 1)) * 100)}
          sx={{
            position: "relative",
            height: 4,
            borderRadius: 999,
            bgcolor: (theme) => alpha(getBase(theme), 0.12),
            "& .MuiLinearProgress-bar": { bgcolor: getColor },
          }}
        />
      </Box>

      <Typography
        variant="caption"
        color="text.secondary"
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          whiteSpace: "nowrap",
          px: 1.5,
          py: { xs: 0.5, sm: 0 },
          width: { xs: "100%", sm: "auto" },
          borderLeft: { xs: 0, sm: 1 },
          borderTop: { xs: 1, sm: 0 },
          borderColor: "divider",
        }}
      >
        {totals.done} of {totals.target}
        {totals.isDone
          ? " — the whole week is done"
          : ` · ${totals.target - totals.done} to go, ${daysLeft} ${daysLeft === 1 ? "day" : "days"} left`}
      </Typography>
    </Card>
  );
};
