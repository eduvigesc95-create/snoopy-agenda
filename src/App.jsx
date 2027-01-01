import { useState, useMemo, useCallback, useEffect } from 'react';
import { MotionConfig } from 'motion/react';
import { Menu } from 'lucide-react';
import { COMPANIONS, resolveSkyMode, resolveActiveTheme } from './data/themes';
import { TRANSLATIONS } from './data/i18n';
import {
  useAgendaStore,
  formatDateKey,
  getDayRecord,
  computeStreak,
  computeLevel,
} from './store/useAgendaStore';
import { getActiveSession, clearSession, subscribeAuthSession } from './store/authStore';
import { useReminders } from './hooks/useReminders';
import AuthScreen from './components/AuthScreen';
import Sidebar from './components/Sidebar';
import MobileBottomNav from './components/MobileBottomNav';
import TodayView from './components/TodayView';
import SettingsModal from './components/SettingsModal';
import ReminderToast from './components/ReminderToast';
import { SpringPage } from './components/ui/AnimateUI';
import {
  JourneyView,
  GoalsView,
} from './components/sections/JourneyGoalsContent';
import SummaryView from './components/sections/SummaryView';
import {
  MoneyView,
  HealthView,
} from './components/sections/MoneyHealthReset';
import {
  CalendarView,
  YearView,
  VisionView,
} from './components/sections/CalendarYearVision';
import ThemesView from './components/sections/ThemesView';
import CycleView from './components/sections/CycleView';

export default function App() {
  const [session, setSession] = useState(() => getActiveSession());
  const [authReady, setAuthReady] = useState(false);
  const [clockTick, setClockTick] = useState(() => Date.now());
  const [preAuthPrefs, setPreAuthPrefs] = useState(() => ({
    companion: 'durazno',
    skyMode: 'auto',
    lang: 'es',
  }));

  useEffect(() => {
    const unsub = subscribeAuthSession((nextSession) => {
      setSession(nextSession);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Re-evaluate automatic hourly theme every minute & when returning to the app
  useEffect(() => {
    const refreshClock = () => setClockTick(Date.now());
    const timer = setInterval(refreshClock, 60 * 1000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') refreshClock();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const store = useAgendaStore(
    session?.id || null,
    session?.name || 'Snoopy Lover',
    session?.email || ''
  );
  const { state } = store;

  const todayKey = useMemo(() => formatDateKey(new Date(clockTick)), [clockTick]);
  const [activeTab, setActiveTab] = useState('today');
  const [dateKey, setDateKey] = useState(todayKey);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeLang = session ? state.lang : preAuthPrefs.lang;
  const activeTheme = useMemo(
    () =>
      resolveActiveTheme({
        themeMode: state.themeMode,
        companion: state.companion,
        themeSchedule: state.themeSchedule,
        date: new Date(clockTick),
      }),
    [state.themeMode, state.companion, state.themeSchedule, clockTick]
  );

  const activeCompanionId = session ? activeTheme.companionId : preAuthPrefs.companion;
  const activeSkyMode = session ? activeTheme.skyKey : preAuthPrefs.skyMode;

  const t = TRANSLATIONS[activeLang] || TRANSLATIONS.es;
  const companion = session
    ? activeTheme.companion
    : COMPANIONS[activeCompanionId] || COMPANIONS.durazno;
  const resolvedSky = session ? activeTheme.skyKey : resolveSkyMode(activeSkyMode, new Date(clockTick));
  const sky = session ? activeTheme.sky : companion.skies[resolvedSky] || companion.skies.day;

  const handleMarkReminderFired = useCallback(
    (dKey, todoId) => {
      store.updateTodo(dKey, todoId, { reminderFired: true });
    },
    [store]
  );

  const reminders = useReminders({
    days: state.days,
    enabled: Boolean(session),
    lang: activeLang,
    onMarkFired: handleMarkReminderFired,
  });

  const dayRecord = getDayRecord(state.days, dateKey);
  const streak = computeStreak(state.days, todayKey);
  const level = computeLevel(state.points || 0);

  const cssVars = {
    '--accent': companion.palette.accent,
    '--accent-hover': companion.palette.accentHover,
    '--accent-soft': companion.palette.accentSoft,
    '--accent-text': companion.palette.accentText,
    '--ink': companion.palette.ink,
    '--ink-muted': companion.palette.inkMuted,
    '--surface': companion.palette.surface,
    '--surface-strong': companion.palette.surfaceStrong,
    '--surface-border': companion.palette.surfaceBorder,
    '--sidebar-bg': companion.palette.sidebarBg,
    '--sky-top': sky.bgTop,
    '--sky-mid': sky.bgMid,
    '--sky-bot': sky.bgBot,
    '--ground': sky.ground,
  };

  const handleAuthenticated = (newSession) => {
    setSession(newSession);
    setActiveTab('today');
  };

  const handleLogout = async () => {
    setPreAuthPrefs({
      companion: activeTheme.companionId || 'durazno',
      skyMode: 'auto',
      lang: state.lang || 'es',
    });
    await clearSession();
    setSession(null);
    setMobileMenuOpen(false);
    setSettingsOpen(false);
  };

  const handleAddTodoWithPush = useCallback(
    async (targetDateKey, textOrPayload, legacyTag) => {
      const created = store.addTodo(targetDateKey, textOrPayload, legacyTag);
      if (created && created.reminder && created.time) {
        const msgId = await reminders.scheduleTaskPush(targetDateKey, created);
        if (msgId) {
          store.updateTodo(targetDateKey, created.id, { pushMessageId: msgId });
        }
      }
    },
    [reminders, store]
  );

  const handleToggleTodoWithPush = useCallback(
    (targetDateKey, todoId) => {
      const rec = getDayRecord(state.days, targetDateKey);
      const found = rec.todos.find((item) => item.id === todoId);
      if (found && !found.done && found.pushMessageId) {
        reminders.cancelTaskPush(found.pushMessageId);
      }
      store.toggleTodo(targetDateKey, todoId);
    },
    [reminders, state.days, store]
  );

  const handleDeleteTodoWithPush = useCallback(
    (targetDateKey, todoId) => {
      const rec = getDayRecord(state.days, targetDateKey);
      const found = rec.todos.find((item) => item.id === todoId);
      if (found && found.pushMessageId) {
        reminders.cancelTaskPush(found.pushMessageId);
      }
      store.deleteTodo(targetDateKey, todoId);
    },
    [reminders, state.days, store]
  );

  const handleUpdateTodoWithPush = useCallback(
    async (targetDateKey, todoId, patch) => {
      const rec = getDayRecord(state.days, targetDateKey);
      const found = rec.todos.find((item) => item.id === todoId);
      if (found && patch.reminder === false && found.pushMessageId) {
        reminders.cancelTaskPush(found.pushMessageId);
        store.updateTodo(targetDateKey, todoId, { ...patch, pushMessageId: null });
        return;
      }
      store.updateTodo(targetDateKey, todoId, patch);
      if (found && patch.reminder === true && (patch.time || found.time)) {
        const updated = { ...found, ...patch };
        const msgId = await reminders.scheduleTaskPush(targetDateKey, updated);
        if (msgId) {
          store.updateTodo(targetDateKey, todoId, { pushMessageId: msgId });
        }
      }
    },
    [reminders, state.days, store]
  );

  const handleOpenDayInToday = (targetDateKey) => {
    setDateKey(targetDateKey);
    setActiveTab('today');
  };

  if (!authReady) {
    return (
      <div
        className={`agenda-shell ${sky.isDark ? 'is-night' : ''}`}
        style={{
          ...cssVars,
          padding: 0,
          gap: 0,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          className="glass-card"
          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '24px 34px' }}
        >
          <img
            src={companion.sprite}
            alt="Snoopy"
            style={{ width: 68, height: 68, objectFit: 'contain' }}
          />
          <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem' }}>
            {activeLang === 'es' ? 'Abriendo tu Agenda Snoopy...' : 'Opening your Snoopy Planner...'}
          </strong>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div
        className={`agenda-shell ${sky.isDark ? 'is-night' : ''}`}
        style={{ ...cssVars, padding: 0, gap: 0 }}
      >
        <div className="agenda-bg-pattern" aria-hidden="true" />
        <AuthScreen
          companion={companion}
          companionId={activeCompanionId}
          sky={sky}
          skyMode={activeSkyMode}
          lang={activeLang}
          t={t}
          year={new Date().getFullYear()}
          onSelectCompanion={(c) => setPreAuthPrefs((p) => ({ ...p, companion: c }))}
          onSelectSkyMode={(s) => setPreAuthPrefs((p) => ({ ...p, skyMode: s }))}
          onToggleLang={() =>
            setPreAuthPrefs((p) => ({ ...p, lang: p.lang === 'es' ? 'en' : 'es' }))
          }
          onAuthenticated={handleAuthenticated}
        />
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={`agenda-shell ${sky.isDark ? 'is-night' : ''}`}
        style={cssVars}
      >
        <div className="agenda-bg-pattern" aria-hidden="true" />

        {/* Mobile Top Bar */}
        <header className="mobile-topbar">
          <button
            type="button"
            className="icon-mini-btn"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Abrir menú"
          >
            <Menu size={20} />
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <img
              src={companion.sprite}
              alt="Snoopy"
              style={{ width: 28, height: 28, objectFit: 'contain' }}
            />
            <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1rem' }}>
              Snoopy {state.year}
            </strong>
          </div>
          <button
            type="button"
            className="lang-pill"
            onClick={() => store.updateSettings({ lang: state.lang === 'es' ? 'en' : 'es' })}
          >
            {state.lang.toUpperCase()}
          </button>
        </header>

        {/* Left Sidebar */}
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          year={state.year}
          companion={companion}
          t={t}
          lang={state.lang}
          onToggleLang={() =>
            store.updateSettings({ lang: state.lang === 'es' ? 'en' : 'es' })
          }
          onOpenSettings={() => setSettingsOpen(true)}
          savePulse={store.savePulse}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          session={session}
          onLogout={handleLogout}
          syncStatus={store.syncStatus}
          onRetrySync={store.pullFromCloud}
        />

        {/* Active Page Canvas with Animate UI Page Transition */}
        <main className="main-canvas">
          <SpringPage pageKey={activeTab}>
            {activeTab === 'today' && (
              <TodayView
                state={state}
                dateKey={dateKey}
                todayKey={todayKey}
                onChangeDateKey={setDateKey}
                dayRecord={dayRecord}
                streak={streak}
                level={level}
                resolvedSky={resolvedSky}
                companion={companion}
                sky={sky}
                t={t}
                onUpdateSettings={store.updateSettings}
                onSetPriority={store.setPriority}
                onTogglePriority={store.togglePriority}
                onAddTodo={handleAddTodoWithPush}
                onUpdateTodo={handleUpdateTodoWithPush}
                onToggleTodo={handleToggleTodoWithPush}
                onDeleteTodo={handleDeleteTodoWithPush}
                onGoToReset={() => setActiveTab('reset')}
                onGoToCalendar={() => setActiveTab('calendar')}
                onOpenSettings={() => setSettingsOpen(true)}
                notificationPermission={reminders.permission}
                isIosInstallNeeded={reminders.isIosInstallNeeded}
                notificationStatus={reminders.statusMessage}
                pushReady={reminders.pushReady}
                vapidConfigured={reminders.vapidConfigured}
                scheduledReady={reminders.scheduledReady}
                bgTestPending={reminders.bgTestPending}
                onRequestNotificationPermission={reminders.requestPermission}
                onTestReminder={reminders.triggerTestReminder}
                onTestClosedApp={reminders.triggerClosedAppTest}
              />
            )}

            {activeTab === 'journey' && (
              <JourneyView
                state={state}
                todayKey={todayKey}
                streak={streak}
                level={level}
                t={t}
              />
            )}

            {activeTab === 'goals' && (
              <GoalsView
                state={state}
                t={t}
                onAddGoal={store.addGoal}
                onUpdateGoalProgress={store.updateGoalProgress}
                onDeleteGoal={store.deleteGoal}
              />
            )}

            {activeTab === 'summary' && (
              <SummaryView
                state={state}
                todayKey={todayKey}
                t={t}
                onNavigateTab={setActiveTab}
                onOpenDayInToday={handleOpenDayInToday}
              />
            )}

            {activeTab === 'money' && (
              <MoneyView
                state={state}
                dateKey={dateKey}
                todayKey={todayKey}
                t={t}
                onAddTransaction={store.addTransaction}
                onDeleteTransaction={store.deleteTransaction}
                onUpdateMoneyPeriod={store.updateMoneyPeriod}
                onResetMoneyPeriod={store.resetMoneyPeriod}
              />
            )}

            {activeTab === 'health' && (
              <HealthView
                state={state}
                dateKey={dateKey}
                dayRecord={dayRecord}
                t={t}
                onUpdateDay={store.updateDay}
                onToggleHabit={store.toggleHabit}
                onAddHabit={store.addHabit}
                onDeleteHabit={store.deleteHabit}
              />
            )}

            {activeTab === 'reset' && (
              <CycleView
                state={state}
                todayKey={todayKey}
                t={t}
                onUpdateMenstrualCycle={store.updateMenstrualCycle}
                onTogglePeriodDay={store.togglePeriodDay}
                onLogPeriodRange={store.logPeriodRange}
                onUpdateCycleDailyLog={store.updateCycleDailyLog}
                onResetMenstrualCycle={store.resetMenstrualCycle}
              />
            )}

            {activeTab === 'calendar' && (
              <CalendarView
                state={state}
                dateKey={dateKey}
                todayKey={todayKey}
                t={t}
                onOpenDayInToday={handleOpenDayInToday}
                onAddTodo={handleAddTodoWithPush}
                onToggleTodo={handleToggleTodoWithPush}
                onDeleteTodo={handleDeleteTodoWithPush}
                notificationPermission={reminders.permission}
                isIosInstallNeeded={reminders.isIosInstallNeeded}
                notificationStatus={reminders.statusMessage}
                pushReady={reminders.pushReady}
                vapidConfigured={reminders.vapidConfigured}
                scheduledReady={reminders.scheduledReady}
                bgTestPending={reminders.bgTestPending}
                onRequestNotificationPermission={reminders.requestPermission}
                onTestReminder={reminders.triggerTestReminder}
                onTestClosedApp={reminders.triggerClosedAppTest}
              />
            )}

            {activeTab === 'year' && (
              <YearView
                state={state}
                t={t}
                onOpenDayInToday={handleOpenDayInToday}
              />
            )}

            {activeTab === 'vision' && (
              <VisionView
                state={state}
                t={t}
                onAddVision={store.addVisionItem}
                onDeleteVision={store.deleteVisionItem}
              />
            )}

            {activeTab === 'themes' && (
              <ThemesView
                state={state}
                activeTheme={activeTheme}
                t={t}
                onUpdateSettings={store.updateSettings}
              />
            )}
          </SpringPage>
        </main>

        {/* Fixed Mobile Bottom Tab Bar (phones & tablets <= 980px) */}
        <MobileBottomNav
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onOpenMore={() => setMobileMenuOpen(true)}
          t={t}
          lang={state.lang}
        />

        <ReminderToast
          toasts={reminders.activeToasts}
          lang={activeLang}
          onDismiss={reminders.dismissToast}
          onCompleteTask={handleToggleTodoWithPush}
        />

        <SettingsModal
          open={settingsOpen}
          state={state}
          session={session}
          t={t}
          onUpdateSettings={store.updateSettings}
          onExportBackup={store.exportBackup}
          onImportBackup={store.importBackup}
          onLogout={handleLogout}
          onClose={() => setSettingsOpen(false)}
        />
      </div>
    </MotionConfig>
  );
}
