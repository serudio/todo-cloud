import { Box, Button, ButtonBase, Card, IconButton, InputBase, Tooltip, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import AddIcon from "@mui/icons-material/Add";
import RemoveIcon from "@mui/icons-material/Remove";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutlineOutlined";
import type { Todo } from "../../types/todo";
import { getSoftColor } from "./colors";
import { getDoneThisWeek, getWeeklyTarget, isWeeklyDoneToday, WEEKLY_TARGETS } from "../../utils/weekly";

type Props = {
  todo: Todo;
  // Just made with Add: the name field takes the cursor.
  isJustAdded?: boolean;
  onChange: (input: { text?: string; weeklyTarget?: number }) => void;
  onCommit: (input: { text?: string; weeklyTarget?: number }) => void;
  onCountOne: () => void;
  onUndoOne: () => void;
  onDelete: () => void;
  isNotToday: boolean;
  onToggleNotToday: () => void;
};

const textButtonSx = { minWidth: 0, p: 0, px: 0.75, fontWeight: 700, textTransform: "lowercase" } as const;

export const WeeklyActivityCard: React.FC<Props> = ({
  todo,
  isJustAdded = false,
  onChange,
  onCommit,
  onCountOne,
  onUndoOne,
  onDelete,
  isNotToday,
  onToggleNotToday,
}) => {
  const done = getDoneThisWeek(todo);
  const target = getWeeklyTarget(todo);
  const left = Math.max(0, target - done);
  const isDone = left === 0;
  const isDoneToday = isWeeklyDoneToday(todo);
  // Counted today, but the week still wants more: marked at the edge.
  const isMarked = isDoneToday && !isDone;
  // Counted today or done for the week: dealt with for now, so it takes less
  // room than what is still to do.
  const isCompact = isDoneToday || isDone;
  const name = todo.text || "this";
  const doneColor = isDone ? "success" : "warning";

  // Folded to one line for the rest of the day: it is still owed this week, so
  // it stays on the page, but not today, and the targets are the part that
  // takes the room. It unfolds at midnight on its own.
  if (isNotToday) {
    return (
      <Card
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1,
          px: 1.5,
          py: 0.25,
          opacity: 0.75,
          bgcolor: (theme) => alpha(theme.palette.text.primary, 0.04),
        }}
      >
        <Typography
          variant="body2"
          sx={{
            flex: 1,
            minWidth: 0,
            letterSpacing: "1.3px",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {todo.text || "untitled"}
        </Typography>
        {/* The section already says not today; what is worth seeing here is
            how far along the week it is. */}
        <Typography
          variant="caption"
          color="text.secondary"
          aria-label={`${done} of ${target} done`}
          sx={{ fontWeight: 700, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}
        >
          {done}/{target}
        </Typography>
        <Button size="small" onClick={onToggleNotToday} aria-label={`Bring ${name} back for today`} sx={{ ...textButtonSx, fontSize: 12 }}>
          today
        </Button>
      </Card>
    );
  }

  // Done for the week: nothing left to choose or count, so one thin line with
  // the name, the tally, and a way to take the last one back.
  if (isDone) {
    return (
      <Card
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 0.75,
          pl: 1.5,
          pr: 0.5,
          minHeight: 28,
          bgcolor: (theme) => alpha(theme.palette.success.main, 0.06),
        }}
      >
        <Typography
          variant="body2"
          sx={{
            flex: 1,
            minWidth: 0,
            letterSpacing: "1.3px",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {todo.text || "untitled"}
        </Typography>
        <Typography
          variant="caption"
          sx={{ color: (theme) => getSoftColor(theme, "success"), fontWeight: 700, whiteSpace: "nowrap" }}
        >
          ✓ {done}/{target}
        </Typography>
        <Tooltip title="Take the last one back">
          <IconButton size="small" onClick={onUndoOne} aria-label={`Take one back from ${name}`} sx={{ p: "2px" }}>
            <RemoveIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>
        <Tooltip title="Remove this">
          <IconButton size="small" onClick={onDelete} aria-label={`Remove ${name}`} sx={{ p: "2px" }}>
            <DeleteOutlineIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>
      </Card>
    );
  }

  return (
    <Card
      sx={{
        position: "relative",
        overflow: "hidden",
        display: "flex",
        alignItems: "center",
        columnGap: 1,
        rowGap: isCompact ? 0 : 0.5,
        px: 1.5,
        py: isCompact ? "2px" : 0.5,
        // Counted today, but the week still wants more: marked at the edge.
        borderLeft: 3,
        borderLeftColor: (theme) => (isMarked ? getSoftColor(theme, "warning", 50) : "transparent"),
        // A narrow column (a phone, or the right-hand one) gets two lines: the
        // name with the count buttons, then the targets with the rest, set by
        // order rather than by a second layout.
        "@container (max-width: 599px)": {
          flexWrap: "wrap",
          "& [data-part='count']": { order: 3 },
          "& [data-part='break']": { display: "block", order: 4 },
          "& [data-part='targets']": { order: 5 },
          "& [data-part='more']": { order: 6, ml: "auto" },
        },
      }}
    >
      <InputBase
        value={todo.text}
        placeholder="what, and how often"
        autoFocus={isJustAdded}
        inputProps={{ "aria-label": "Name" }}
        onChange={(event) => onChange({ text: event.target.value })}
        onBlur={() => onCommit({ text: todo.text })}
        sx={{
          flex: "1 1 0",
          minWidth: 0,
          fontSize: isCompact ? "0.875rem" : "1rem",
          letterSpacing: "1.3px",
          "& input": { py: isCompact ? 0 : 0.5 },
        }}
      />

      {/* How often, as the whole range rather than a box to type in: a target
          is set once and is always a single digit. The progress is in the
          numbers themselves: those already done are bold and coloured, those still to do
          up to the target are grey, and the ones past it are fainter. */}
      <Box data-part="targets" sx={{ width: 196 }}>
        <Box role="radiogroup" aria-label="Times a week" sx={{ display: "flex" }}>
          {WEEKLY_TARGETS.map((chipTarget) => {
            const isTarget = chipTarget === target;
            // Only where the week has got to: the one number, not a run of them.
            const isCounted = chipTarget === done;
            const isOwed = chipTarget <= target;
            const targetLabel = `${chipTarget} ${chipTarget === 1 ? "time" : "times"} a week`;
            const radius = isCompact ? 9 : 11;

            return (
              <Tooltip
                key={chipTarget}
                // The count lives here, on hover: the coloured numbers already
                // show how far along it is.
                title={isTarget ? `${targetLabel} · ${isDone ? "done for the week" : `${left} to go`}` : targetLabel}
                placement="top"
                disableInteractive
              >
                <ButtonBase
                  role="radio"
                  aria-checked={isTarget}
                  aria-label={targetLabel}
                  onClick={() => onCommit({ weeklyTarget: chipTarget })}
                  sx={{
                    flex: 1,
                    height: isCompact ? 20 : 24,
                    fontSize: isCompact ? 12 : 13,
                    borderRadius: "50%",
                    // Done ones bold in the row's colour, still owed grey, past
                    // the target faint.
                    color: (theme) =>
                      isCounted ? getSoftColor(theme, doneColor, 85) : isOwed ? "text.secondary" : "text.disabled",
                    fontWeight: isCounted ? 700 : 400,
                    "&:hover": { color: "text.primary" },
                    // The target as a filled circle, the one thing the row says
                    // loudly.
                    ...(isTarget && {
                      color: `${doneColor}.contrastText`,
                      fontWeight: 700,
                      "&:hover": { color: `${doneColor}.contrastText` },
                      background: (theme) =>
                        `radial-gradient(circle closest-side, ${getSoftColor(theme, doneColor, 85)} ${radius}px, transparent ${radius + 0.5}px)`,
                    }),
                  }}
                >
                  {chipTarget}
                </ButtonBase>
              </Tooltip>
            );
          })}
        </Box>
      </Box>

      {/* The narrow layout's line break, between the count buttons and the targets. */}
      <Box data-part="break" sx={{ display: "none", flexBasis: "100%", height: 0 }} />

      <Box data-part="count" sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
        <Tooltip title="Take the last one back">
          <span>
            <IconButton
              size="small"
              onClick={onUndoOne}
              disabled={done === 0}
              aria-label={`Take one back from ${name}`}
              sx={{ p: isCompact ? "2px" : undefined }}
            >
              <RemoveIcon fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>

        <Tooltip title="Did it once">
          <IconButton
            size="small"
            onClick={onCountOne}
            aria-label={`Count one for ${name}`}
            sx={{
              border: 1,
              borderColor: "divider",
              p: isCompact ? "2px" : undefined,
              color: (theme) => getSoftColor(theme, doneColor),
            }}
          >
            <AddIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>

      {/* Counted today: there is nothing to put off for today, and removing it
          can wait for a day it is not in the middle of being done. */}
      {!isMarked && (
      <Box data-part="more" sx={{ display: "flex", alignItems: "center", gap: 0.25 }}>
        <Tooltip title="Not today: fold it away until tomorrow">
          <Button
            size="small"
            onClick={onToggleNotToday}
            aria-label={`Not today for ${name}`}
            sx={{ ...textButtonSx, minHeight: isCompact ? 24 : undefined }}
          >
            <s>today</s>
          </Button>
        </Tooltip>

        <Tooltip title="Remove this">
          <IconButton
            size="small"
            onClick={onDelete}
            aria-label={`Remove ${name}`}
            sx={{ p: isCompact ? "2px" : undefined }}
          >
            <DeleteOutlineIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>
      )}
    </Card>
  );
};
