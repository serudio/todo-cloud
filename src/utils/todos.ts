import type { CustomLink, Todo, TodoListItems, TodoTag } from "../types/todo";
import dayjs from "dayjs";
import { getDateInputValue, getLocalDateKey } from "./date";
import { MAX_WEEKLY_TARGET } from "../constants/weekly";
import { CLOUD_ITEM_FONT_SIZE, CLOUD_ITEM_HEIGHT } from "../constants/ui";
import { MAX_ITEM_WEIGHT } from "./lists";

export const SNOOZE_DURATION_MS = 60 * 60 * 1000;

export const getWeekTodos = (todos: Todo[]) => todos.filter((todo) => todo.productiveWeek);

// Putting a task on the pile takes it out of the cloud, the way setting one aside
// does, but with the opposite intent: it is queued up rather than pushed away.
export const markTodoForWeek = (todo: Todo) => ({
  ...todo,
  productiveWeek: true,
  notNow: false,
  notNowDate: null,
  notToday: false,
  notTodayDate: null,
  snoozedUntil: null,
});

export const markTodoOutOfWeek = (todo: Todo) => ({ ...todo, productiveWeek: false });

// The whole pile moves back to the cloud at once: that is the point of gathering it.
export const getTodosWithWeekReleased = (todos: Todo[]) =>
  todos.map((todo) => (todo.productiveWeek ? markTodoOutOfWeek(todo) : todo));

export const markTodoNow = (todo: Todo) => ({
  ...todo,
  notNow: false,
  notNowDate: null,
  notToday: false,
  notTodayDate: null,
  snoozedUntil: null,
});

// Snoozing lives on the todo itself, so it is saved with the list and a task
// snoozed on a phone is still snoozed when the same list is opened elsewhere.
export const markTodoSnoozed = (todo: Todo, durationMs = SNOOZE_DURATION_MS) => ({
  ...todo,
  snoozedUntil: Date.now() + durationMs,
});

export const markTodoAwake = (todo: Todo) => ({ ...todo, snoozedUntil: null });

export const isTodoSnoozed = (todo: Todo, now = Date.now()) =>
  typeof todo.snoozedUntil === "number" && todo.snoozedUntil > now;
export const markTodoNotNow = (todo: Todo) => ({
  ...todo,
  notNow: true,
  notNowDate: getLocalDateKey(),
  notToday: false,
  notTodayDate: null,
});
export const markTodoNotToday = (todo: Todo) => ({ ...todo, notToday: true, notTodayDate: getLocalDateKey() });

export const markTodoBackToday = (todo: Todo) => ({ ...todo, notToday: false, notTodayDate: null });
export const markTodoDone = (todo: Todo) => {
  const now = new Date().toISOString();
  const newDone = !todo.done;
  return {
    ...todo,
    done: !todo.done,
    doneAt: newDone ? now : null,
    snoozedUntil: null,
    notNow: newDone ? todo.notNow : false,
    notToday: newDone ? todo.notToday : false,
    notTodayDate: newDone ? todo.notTodayDate : null,
  };
};
export const restoreTodoFromDone = (todo: Todo): Todo => {
  const today = getLocalDateKey();
  return {
    ...todo,
    count: todo.count + 1,
    done: false,
    doneAt: null,
    notNow: false,
    productiveWeek: false,
    notNowDate: null,
    snoozedUntil: null,
    notToday: false,
    notTodayDate: null,
    lastAddedDate: today,
  };
};
export const getNewTodo = (todoText: string): Todo => {
  const today = getLocalDateKey();
  return {
    id: crypto.randomUUID(),
    text: todoText,
    done: false,
    doneAt: null,
    count: 1,
    lastAddedDate: today,
    repeatAtEndOfDay: false,
    lastAutoAddedDate: null,
    tagId: null,
    link: null,
    dueDate: null,
    notNow: false,
    productiveWeek: false,
    notNowDate: null,
    snoozedUntil: null,
    notToday: false,
    notTodayDate: null,
    weeklyTarget: null,
    weeklyDoneDates: [],
  };
};

export const getDoneTodos = (todos: Todo[]) => {
  return [...todos]
    .filter((todo) => todo.done)
    .sort((a, b) => {
      if (a.doneAt && b.doneAt) return b.doneAt.localeCompare(a.doneAt);
      if (a.doneAt) return -1;
      if (b.doneAt) return 1;

      return b.count - a.count;
    });
};
// A "not now" todo comes back to the main list on the day it is due.
export const isTodoNotNow = (todo: Todo) => todo.notNow && !shouldHighlightDueDate(todo.dueDate);

export const getNotNowTodos = (todos: Todo[]) => todos.filter((todo) => !todo.done && isTodoNotNow(todo));
// Alphabetical by text, ignoring case and accents. Anything else keeps the stored
// order, which is insertion order: newest or most recently re-added first.
export const getTodosSortedByName = (todos: Todo[]) =>
  [...todos].sort((first, second) => first.text.localeCompare(second.text, undefined, { sensitivity: "base" }));

export const getNotTodayTodos = (todos: Todo[]) =>
  todos.filter((todo) => !todo.done && !isTodoNotNow(todo) && todo.notToday);

// Normalizes a custom link URL and adds https:// when the scheme is missing.
export function normalizeCustomLinkUrl(url: string) {
  const trimmedUrl = url.trim();
  if (!trimmedUrl) return "";

  return /^https?:\/\//i.test(trimmedUrl) ? trimmedUrl : `https://${trimmedUrl}`;
}

export function parseTodoListItems(items: unknown): TodoListItems {
  if (Array.isArray(items)) {
    return {
      todos: parseTodos(items),
      tags: [],
      links: [],
      notes: "",
    };
  }

  if (!items || typeof items !== "object") {
    return {
      todos: [],
      tags: [],
      links: [],
      notes: "",
    };
  }

  const listItems = items as Record<string, unknown>;
  const todosSource = Array.isArray(listItems.todos)
    ? listItems.todos
    : Array.isArray(listItems.items)
      ? listItems.items
      : Array.isArray(listItems.todosList)
        ? listItems.todosList
        : [];

  return {
    todos: parseTodos(todosSource),
    tags: parseTags(listItems.tags),
    links: parseCustomLinks(listItems.links),
    notes: parseNotes(listItems.notes),
  };
}

export function parseTodoListColumns(items: unknown, tags: unknown, links: unknown, notes: unknown): TodoListItems {
  return {
    todos: parseTodos(items),
    tags: parseTags(tags),
    links: parseCustomLinks(links),
    notes: parseNotes(notes),
  };
}

export function parseTodos(items: unknown): Todo[] {
  if (!Array.isArray(items)) return [];

  const todos = items.flatMap((item) => {
    if (!item || typeof item !== "object") return [];

    const todo = item as Record<string, unknown>;

    if (typeof todo.id === "string" && typeof todo.text === "string" && typeof todo.done === "boolean") {
      return [
        {
          id: todo.id,
          text: todo.text,
          done: todo.done,
          doneAt: typeof todo.doneAt === "string" ? todo.doneAt : null,
          count: typeof todo.count === "number" && todo.count >= 0 ? todo.count : 1,
          lastAddedDate: typeof todo.lastAddedDate === "string" ? todo.lastAddedDate : null,
          repeatAtEndOfDay: todo.repeatAtEndOfDay === true,
          lastAutoAddedDate: typeof todo.lastAutoAddedDate === "string" ? todo.lastAutoAddedDate : null,
          tagId: typeof todo.tagId === "string" ? todo.tagId : null,
          link: typeof todo.link === "string" && todo.link.trim() ? todo.link : null,
          dueDate: parseDueDate(todo.dueDate),
          notNow: todo.notNow === true,
          productiveWeek: todo.productiveWeek === true,
          notNowDate: typeof todo.notNowDate === "string" ? todo.notNowDate : null,
          snoozedUntil:
            typeof todo.snoozedUntil === "number" && Number.isFinite(todo.snoozedUntil) ? todo.snoozedUntil : null,
          notToday: todo.notToday === true,
          notTodayDate: typeof todo.notTodayDate === "string" ? todo.notTodayDate : null,
          weeklyTarget: parseWeeklyTarget(todo.weeklyTarget),
          weeklyDoneDates: parseWeeklyDoneDates(todo.weeklyDoneDates),
        },
      ];
    }

    return [];
  });

  return mergeDuplicateTodos(todos);
}

function parseTags(items: unknown): TodoTag[] {
  if (!Array.isArray(items)) return [];

  return items.flatMap((item) => {
    if (!item || typeof item !== "object") return [];

    const tag = item as Record<string, unknown>;

    if (typeof tag.id === "string" && typeof tag.name === "string" && typeof tag.color === "string") {
      return [
        {
          id: tag.id,
          name: tag.name.trim().replace(/\s+/g, " "),
          color: tag.color,
        },
      ];
    }

    return [];
  });
}

function parseCustomLinks(items: unknown): CustomLink[] {
  if (!Array.isArray(items)) return [];

  return items.flatMap((item) => {
    if (!item || typeof item !== "object") return [];

    const link = item as Record<string, unknown>;

    if (typeof link.id === "string" && typeof link.name === "string" && typeof link.url === "string") {
      return [
        {
          id: link.id,
          name: link.name.trim().replace(/\s+/g, " "),
          url: link.url.trim(),
        },
      ];
    }

    return [];
  });
}

function parseNotes(notes: unknown) {
  return typeof notes === "string" ? notes : "";
}

export function normalizeTodoText(text: string) {
  return text.trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

export function formatDateKey(dateValue: string | number | null) {
  if (!dateValue) return "not saved yet";

  const dateInputValue = getDateInputValue(dateValue);
  if (!dateInputValue) return "not saved yet";

  return dayjs(dateInputValue).format("MMM D, YYYY");
}

export function shouldHighlightDueDate(dueDate: string | number | null) {
  const dueDateInputValue = getDateInputValue(dueDate);
  if (!dueDateInputValue) return false;

  // On the day itself, not the day before: a reminder a day early was read as
  // "due today", and the real due day looked no different from the one before.
  return !dayjs().isBefore(dayjs(dueDateInputValue), "day");
}

export function getStartOfDayTimestamp(dateKey: string) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day, 0, 0, 0, 0).getTime();
}

export function isStaleTodo(lastAddedDate: string | null, date = new Date()) {
  if (!lastAddedDate) return false;

  const [year, month, day] = lastAddedDate.split("-").map(Number);
  const addedDate = new Date(year, month - 1, day);
  const staleBefore = new Date(date);
  staleBefore.setMonth(staleBefore.getMonth() - 1);
  staleBefore.setHours(0, 0, 0, 0);

  return addedDate <= staleBefore;
}

function mergeDuplicateTodos(todos: Todo[]) {
  const todosByText = new Map<string, Todo>();

  for (const todo of todos) {
    // A quota keeps its own key: a task and a weekly task can share a name, and
    // folding them together would throw away a week of counts.
    const normalizedText = todo.weeklyTarget === null ? normalizeTodoText(todo.text) : `weekly:${todo.id}`;
    const existingTodo = todosByText.get(normalizedText);

    if (!existingTodo) {
      todosByText.set(normalizedText, {
        ...todo,
        text: todo.text.trim().replace(/\s+/g, " "),
      });
      continue;
    }

    todosByText.set(normalizedText, {
      ...existingTodo,
      done: existingTodo.done && todo.done,
      doneAt: getLatestDate(existingTodo.doneAt, todo.doneAt),
      count: existingTodo.count + todo.count,
      lastAddedDate: getLatestDate(existingTodo.lastAddedDate, todo.lastAddedDate),
      repeatAtEndOfDay: existingTodo.repeatAtEndOfDay || todo.repeatAtEndOfDay,
      lastAutoAddedDate: getLatestDate(existingTodo.lastAutoAddedDate, todo.lastAutoAddedDate),
      tagId: existingTodo.tagId ?? todo.tagId,
      dueDate: existingTodo.dueDate ?? todo.dueDate,
      notNow: existingTodo.notNow && todo.notNow,
      notToday: existingTodo.notToday && todo.notToday,
      notTodayDate:
        existingTodo.notToday && todo.notToday ? getLatestDate(existingTodo.notTodayDate, todo.notTodayDate) : null,
    });
  }

  return [...todosByText.values()];
}

// A target typed into an older version, or nothing at all: anything that is not
// a usable number of times a week leaves the task an ordinary one.
function parseWeeklyTarget(target: unknown) {
  if (typeof target !== "number" || !Number.isFinite(target)) return null;

  return Math.min(MAX_WEEKLY_TARGET, Math.max(1, Math.round(target)));
}

function parseWeeklyDoneDates(doneDates: unknown) {
  if (!Array.isArray(doneDates)) return [];

  return doneDates
    .filter((doneDate): doneDate is number => typeof doneDate === "number" && Number.isFinite(doneDate))
    .sort((first, second) => first - second);
}

function parseDueDate(dueDate: unknown) {
  if (typeof dueDate === "number" && Number.isFinite(dueDate)) {
    return dueDate;
  }

  if (typeof dueDate !== "string") return null;

  const dateInputValue = getDateInputValue(dueDate);
  if (dateInputValue) {
    return getStartOfDayTimestamp(dateInputValue);
  }

  const timestamp = Date.parse(dueDate);
  return Number.isNaN(timestamp) ? null : timestamp;
}

function getLatestDate(firstDate: string | null, secondDate: string | null) {
  if (!firstDate) return secondDate;
  if (!secondDate) return firstDate;

  return firstDate > secondDate ? firstDate : secondDate;
}

// A task grows with its count, so what keeps coming back takes more of the
// cloud. A count of 1 is the base size, the same as the not-today chips; each
// step adds 3px of text, up to the weight cap, and the tile keeps its shape.
export function getCloudItemSize(count: number) {
  const weight = Math.min(MAX_ITEM_WEIGHT, Math.max(1, count));
  const fontSize = CLOUD_ITEM_FONT_SIZE + (weight - 1) * 3;

  return {
    fontSize,
    // The least it is: a long name wraps and the tile grows to hold it.
    height: Math.round((fontSize * CLOUD_ITEM_HEIGHT) / CLOUD_ITEM_FONT_SIZE),
    // Wider with the text, so a big name keeps a few words to a line
    // instead of one.
    maxWidth: 300 + (fontSize - CLOUD_ITEM_FONT_SIZE) * 8,
  };
}

// Applies one daily repeat to todos marked for end-of-day auto-add.
function getTodosWithEndOfDayRepeats(currentTodos: Todo[]) {
  const today = getLocalDateKey();
  let hasChanges = false;

  const newTodos = currentTodos.map((todo) => {
    if (!todo.repeatAtEndOfDay) return todo;

    if (!todo.lastAutoAddedDate) {
      hasChanges = true;
      return { ...todo, lastAutoAddedDate: today };
    }

    if (todo.lastAutoAddedDate >= today) return todo;

    hasChanges = true;
    return {
      ...todo,
      done: false,
      doneAt: null,
      notNow: false,
      notToday: false,
      notTodayDate: null,
      count: todo.count + 1,
      lastAddedDate: today,
      lastAutoAddedDate: today,
    };
  });

  return hasChanges ? newTodos : null;
}

// Moves "not today" todos back into the cloud after their saved day passes.
function getTodosWithExpiredNotTodayCleared(currentTodos: Todo[]) {
  const today = getLocalDateKey();
  let hasChanges = false;

  const newTodos = currentTodos.map((todo) => {
    if (!todo.notToday || todo.notTodayDate === today) return todo;

    hasChanges = true;
    if (!todo.notTodayDate) {
      return {
        ...todo,
        notTodayDate: today,
      };
    }

    return {
      ...todo,
      notToday: false,
      notTodayDate: null,
    };
  });

  return hasChanges ? newTodos : null;
}

// Moves "not now" todos back into the cloud on the day they are due.
function getTodosWithDueNotNowCleared(currentTodos: Todo[]) {
  let hasChanges = false;

  const newTodos = currentTodos.map((todo) => {
    if (todo.done || !todo.notNow || !shouldHighlightDueDate(todo.dueDate)) return todo;

    hasChanges = true;
    return markTodoNow(todo);
  });

  return hasChanges ? newTodos : null;
}

// "Not now" runs to the end of the month: on that month's last day everything set
// aside comes back to the list with its count reset, and on no other day.
export function getTodosWithMonthlyNotNowReleased(currentTodos: Todo[], date = new Date()) {
  const day = dayjs(date);

  if (!day.isSame(day.endOf("month"), "day")) return null;

  const today = getLocalDateKey(date);
  let hasChanges = false;

  const newTodos = currentTodos.map((todo) => {
    // Something set aside today keeps its reprieve until the next month ends.
    if (todo.done || !todo.notNow || todo.notNowDate === today) return todo;

    hasChanges = true;

    return { ...markTodoNow(todo), count: 1 };
  });

  return hasChanges ? newTodos : null;
}

// Sends the given set of hidden tasks back to the list at once. Counts are left
// alone, matching what clicking a single one does; only the monthly rule resets them.
// The flag check keeps a task that is not actually hidden from being rewritten.
function getTodosReleased(todos: Todo[], releasedIds: string[], isHidden: (todo: Todo) => boolean) {
  const idsToRelease = new Set(releasedIds);

  return todos.map((todo) => (idsToRelease.has(todo.id) && isHidden(todo) ? markTodoNow(todo) : todo));
}

export const getTodosWithNotNowReleased = (todos: Todo[], releasedIds: string[]) =>
  getTodosReleased(todos, releasedIds, (todo) => todo.notNow);

export const getTodosWithNotTodayReleased = (todos: Todo[], releasedIds: string[]) =>
  getTodosReleased(todos, releasedIds, (todo) => todo.notToday);

// Puts every task back to the size a brand new one has. Todos that are already
// there keep their identity, so nothing is saved that did not actually change.
export function getTodosWithResetCounts(todos: Todo[]) {
  return todos.map((todo) => (todo.count === 1 ? todo : { ...todo, count: 1 }));
}

// Which todos the daily pass handed back to the list, so the app can say so. It
// covers every reason a task stops being set aside: the end of its month, and a
// due date coming close.
export function getReleasedFromNotNow(previousTodos: Todo[], newTodos: Todo[]) {
  const setAsideIds = new Set(previousTodos.filter((todo) => todo.notNow).map((todo) => todo.id));

  return newTodos.filter((todo) => setAsideIds.has(todo.id) && !todo.notNow);
}

// Combines all midnight-driven todo changes into one update pass.
export function getTodosWithDailyUpdates(currentTodos: Todo[]) {
  const dailyUpdates = [
    getTodosWithExpiredNotTodayCleared,
    getTodosWithMonthlyNotNowReleased,
    getTodosWithDueNotNowCleared,
    getTodosWithEndOfDayRepeats,
  ];
  const newTodos = dailyUpdates.reduce((todos, applyUpdate) => applyUpdate(todos) ?? todos, currentTodos);

  return newTodos === currentTodos ? null : newTodos;
}
