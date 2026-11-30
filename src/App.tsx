import { useState } from "react";
import { SetupRequired } from "./components/AppState/SetupRequired";
import { AuthCard } from "./components/AuthCard";
import { DeletedCard } from "./components/DeletedCard/DeletedCard";
import { DoneCard } from "./components/DoneCard/DoneCard";
import { LinksCard } from "./components/LinksCard/LinksCard";
import { NotesCard } from "./components/NotesCard.tsx";
import { NotNowList } from "./components/NotNowList.tsx";
import { ProductiveWeekCard } from "./components/ProductiveWeekCard.tsx";
import { SettingsDialog } from "./components/SettingsDialog.tsx";
import { TodoCloud } from "./components/TodoCloud/TodoCloud";
import { WeeklyPage } from "./components/Weekly/WeeklyPage";
import { WeeklyChips } from "./components/Weekly/WeeklyChips";
import { ResetCountsButton } from "./components/Shared/ResetCountsButton";
import { isSupabaseConfigured } from "./supabase";
import { Box, Drawer } from "@mui/material";
import { Header } from "./components/Layout";
import { PanelHandle } from "./components/Layout/PanelHandle";
import { AddTask } from "./components/TodoCloud/AddTask.tsx";
import { LoadingComponent } from "./components/Layout/LoadingComponent.tsx";
import { RefreshBar } from "./components/Layout/RefreshBar";
import { useAppInit } from "./hooks/app.ts";
import { NotificationsToast } from "./components/Layout/NotificationAlert";
import { navigate, useRoute, weeklyPath } from "./hooks/route.ts";
import { useSectionSettings } from "./hooks/settings.ts";
import { markWeeklyDone } from "./utils/weekly.ts";
import { SIDE_PANEL_WIDTH } from "./constants/ui.ts";
import { useIsMobile } from "./hooks/mobile.ts";
import { useToday } from "./hooks/day.ts";
import { ListsPage } from "./components/Lists/ListsPage";
import { ListPage } from "./components/Lists/ListPage";
import { ListEditor } from "./components/Lists/ListEditor";
import { PointsPage } from "./components/Points/PointsPage";
import { GoalPage } from "./components/Points/GoalPage";

// A page wrapper for routes that are not the todo cloud itself.
const PageLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Box sx={{ bgcolor: "background.body", color: "text.primary", minHeight: "100vh" }}>
    <Box sx={{ width: "min(1100px, calc(100% - 16px))", margin: "0 auto", paddingTop: 2, paddingBottom: 2 }}>
      {children}
    </Box>
  </Box>
);

export default function App() {
  const route = useRoute();
  const isMobile = useIsMobile();
  const { sections, toggleSection } = useSectionSettings();
  // Not read here: it re-renders the app when the date changes, so everything
  // below that draws a distinction about today redraws with the new one.
  useToday();
  // Not a route: settings only change how the page behind them looks, and
  // leaving that page to flip a switch hid the thing being switched.
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const {
    session,
    isLoadingSession,

    saveError,

    refreshTodoList,

    showLeftMenu,
    handleLeftMenuClick,
    showRightMenu,
    handleRightMenuClick,
    isCloudSortedByName,
    handleCloudSortClick,
    isFullWidth,
    handleFullWidthClick,
    toggleTodoInWeek,
    moveWeekToMain,
    search,
    setSearch,

    todos,
    deletedTodos,
    deleteTodo,
    updateTodo,
    updateTodos,
    applyToTodo,
    addTodo,
    clearDeletedItems,
    removeDeletedItem,
    restoreDeletedItem,
    isLoadingTodos,

    tags,
    deleteTag,
    updateTags,

    links,
    notes,

    updateLinks,
    updateNotes,

    notification,
    setNotification,
    closeNotification,
  } = useAppInit();

  // One dialog shared by the pages that offer it, rather than one per page:
  // the theme is in here now, so anywhere you can sit and read should have it.
  const settingsDialog = (
    <SettingsDialog
      open={isSettingsOpen}
      onClose={() => setIsSettingsOpen(false)}
      sections={sections}
      onToggleSection={toggleSection}
      tags={tags}
      updateTags={updateTags}
      onDeleteTag={deleteTag}
      setNotification={setNotification}
    />
  );

  // While the list is read again — opened, refreshed, or come back to from
  // another tab — the page waits for it: dimmed, and inert so nothing can be
  // clicked, focused or typed into. A change made in that moment would land on
  // the copy about to be replaced and be lost.
  const pageLoader = <LoadingComponent loading={isLoadingTodos} />;

  if (!isSupabaseConfigured) return <SetupRequired />;

  // Share links open without an account, so this route comes before the auth gate.
  if (route.name === "shared") {
    return (
      <PageLayout>
        <ListEditor shareToken={route.shareToken} />
      </PageLayout>
    );
  }

  if (!session) return <AuthCard />;
  if (isLoadingSession) return <LoadingComponent loading />;

  if (route.name === "lists") {
    return (
      <PageLayout>
        <ListsPage userId={session.user.id} />
      </PageLayout>
    );
  }

  if (route.name === "list") {
    return (
      <PageLayout>
        <ListPage userId={session.user.id} listId={route.listId} />
      </PageLayout>
    );
  }

  if (route.name === "weekly") {
    return (
      <Box sx={{ bgcolor: "background.body", color: "text.primary", minHeight: "100vh" }} inert={isLoadingTodos}>
        <RefreshBar isLoading={isLoadingTodos} />
        {pageLoader}
        <WeeklyPage
          todos={todos}
          isLoadingTodos={isLoadingTodos}
          applyToTodo={applyToTodo}
          addTodo={addTodo}
          deleteTodo={deleteTodo}
          onSettingsClick={() => setIsSettingsOpen(true)}
          onRefresh={refreshTodoList}
        />
        {/* Here too: a save refused because the list changed elsewhere says so,
            and this page saves counts as often as the cloud saves tasks. */}
        <NotificationsToast notification={notification} onClose={closeNotification} />
        {settingsDialog}
      </Box>
    );
  }

  if (route.name === "points") {
    return (
      <PageLayout>
        <PointsPage userId={session.user.id} />
      </PageLayout>
    );
  }

  if (route.name === "goal") {
    return (
      <PageLayout>
        <GoalPage userId={session.user.id} goalId={route.goalId} />
      </PageLayout>
    );
  }

  return (
    <Box sx={{ bgcolor: "background.body", color: "text.primary" }} inert={isLoadingTodos}>
      <RefreshBar isLoading={isLoadingTodos} />
      {pageLoader}
      {saveError && <p>{saveError}</p>}

      <NotificationsToast notification={notification} onClose={closeNotification} />

      {settingsDialog}

      <AddTask
        todos={todos}
        isLoadingTodos={isLoadingTodos}
        updateTodos={updateTodos}
        setNotification={setNotification}
      />

      <Box
        sx={{
          paddingTop: 1,
          // The add-task bar is fixed to the bottom, so the last task needs room to
          // scroll clear of it instead of ending up underneath.
          paddingBottom: { xs: 10, md: 12 },
          minHeight: "calc(100vh - 16px)",
          width: isFullWidth ? "calc(100% - 16px)" : "min(1300px, calc(100% - 16px))",
          display: "flex",
          justifyContent: "center",
          gap: 2,
          margin: "0 auto",
        }}
      >
        <Drawer
          open={showLeftMenu && !isFullWidth}
          onClose={handleLeftMenuClick}
          variant={isMobile ? "temporary" : "persistent"}
          anchor="left"
        >
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              gap: 2,
              width: SIDE_PANEL_WIDTH,
              p: 1,
            }}
          >
            {sections.links && (
              <LinksCard links={links} updateLinks={updateLinks} setNotification={setNotification} search={search} />
            )}
            {sections.productiveWeek && (
              <ProductiveWeekCard
                todos={todos}
                tags={tags}
                search={search}
                onToggleTodo={toggleTodoInWeek}
                onMoveAllToMain={moveWeekToMain}
              />
            )}
            {sections.notNow && (
              <NotNowList tags={tags} todos={todos} updateTodo={updateTodo} updateTodos={updateTodos} search={search} />
            )}
            {sections.notes && <NotesCard notes={notes} setNotes={updateNotes} />}
          </Box>
        </Drawer>

        {/* Not shown in full width: there is no panel there to close, and the
            seam would be a line against nothing. */}
        {!isFullWidth && (
          <PanelHandle side="left" isOpen={showLeftMenu} onToggle={handleLeftMenuClick} />
        )}

        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            gap: 2,
            flex: 1,
            // Never wider than the screen: without this a long chip in a strip
            // stretches the column past a phone's edges, and the centred page
            // spills off the left where it cannot be scrolled to.
            minWidth: 0,
            maxWidth: isFullWidth ? "none" : 1000,
          }}
        >
          <Header
            isLoadingTodos={isLoadingTodos}
            onRefresh={refreshTodoList}
            onLeftMenuClick={handleLeftMenuClick}
            onRightMenuClick={handleRightMenuClick}
            // As the drawers are: full width hides both whatever they were set to.
            isLeftMenuOpen={showLeftMenu && !isFullWidth}
            isRightMenuOpen={showRightMenu && !isFullWidth}
            onWeeklyClick={() => navigate(weeklyPath)}
            onSettingsClick={() => setIsSettingsOpen(true)}
            links={links}
            updateLinks={updateLinks}
            setNotification={setNotification}
            isCloudSortedByName={isCloudSortedByName}
            onCloudSortClick={handleCloudSortClick}
            isFullWidth={isFullWidth}
            onFullWidthClick={handleFullWidthClick}
            search={search}
            onSearchChange={setSearch}
            email={session.user.email}
          />
          {sections.weekly && (
            <WeeklyChips
              todos={todos}
              search={search}
              onCountOne={(todoId) => applyToTodo(todoId, (todo) => markWeeklyDone(todo))}
            />
          )}
          <TodoCloud
            todos={todos}
            updateTodo={updateTodo}
            isLoadingTodos={isLoadingTodos}
            isSortedByName={isCloudSortedByName}
            search={search}
            tags={tags}
            onToggleWeek={toggleTodoInWeek}
            onCountWeekly={(todoId) => applyToTodo(todoId, (todo) => markWeeklyDone(todo))}
            updateTodos={updateTodos}
            deleteTodo={deleteTodo}
          />
        </Box>

        {!isFullWidth && (
          <PanelHandle side="right" isOpen={showRightMenu} onToggle={handleRightMenuClick} />
        )}

        <Drawer
          open={showRightMenu && !isFullWidth}
          onClose={handleRightMenuClick}
          anchor="right"
          variant={isMobile ? "temporary" : "persistent"}
        >
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              gap: 2,
              width: SIDE_PANEL_WIDTH,
              p: 1,
            }}
          >
            {sections.done && (
              <DoneCard todos={todos} updateTodo={updateTodo} tags={tags} search={search} onDeleteTodo={deleteTodo} />
            )}
            {sections.deleted && (
              <DeletedCard
                deletedTodos={deletedTodos}
                search={search}
                onClear={clearDeletedItems}
                onRemoveDeletedTodo={removeDeletedItem}
                onRestoreDeletedTodo={restoreDeletedItem}
              />
            )}
            <ResetCountsButton todos={todos} updateTodos={updateTodos} />
          </Box>
        </Drawer>
      </Box>
    </Box>
  );
}
