import { useState, useMemo } from 'react';
import { Menu } from 'lucide-react';
import { COMPANIONS, resolveSkyMode } from './data/themes';
import { TRANSLATIONS } from './data/i18n';
import {
  useAgendaStore,
  formatDateKey,
  getDayRecord,
  computeStreak,
  computeLevel,
} from './store/useAgendaStore';
import Sidebar from './components/Sidebar';
import TodayView from './components/TodayView';
import SettingsModal from './components/SettingsModal';
import {
  JourneyView,
  GoalsView,
  ContentView,
} from './components/sections/JourneyGoalsContent';
import {
  MoneyView,
  HealthView,
  ResetView,
} from './components/sections/MoneyHealthReset';
import {
  CalendarView,
  YearView,
  VisionView,
} from './components/sections/CalendarYearVision';

export default function App() {
  const store = useAgendaStore();
  const { state } = store;

  const todayKey = useMemo(() => formatDateKey(new Date()), []);
  const [activeTab, setActiveTab] = useState('today');
  const [dateKey, setDateKey] = useState(todayKey);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const t = TRANSLATIONS[state.lang] || TRANSLATIONS.es;
  const companion = COMPANIONS[state.companion] || COMPANIONS.amor;
  const resolvedSky = resolveSkyMode(state.skyMode);
  const sky = companion.skies[resolvedSky] || companion.skies.day;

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

  const handleOpenDayInToday = (targetDateKey) => {
    setDateKey(targetDateKey);
    setActiveTab('today');
  };

  return (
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
      />

      {/* Active Page Canvas */}
      <main className="main-canvas">
        {activeTab === 'today' && (
          <TodayView
            state={state}
            dateKey={dateKey}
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
            onAddTodo={store.addTodo}
            onToggleTodo={store.toggleTodo}
            onDeleteTodo={store.deleteTodo}
            onGoToReset={() => setActiveTab('reset')}
            onOpenSettings={() => setSettingsOpen(true)}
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

        {activeTab === 'content' && (
          <ContentView
            state={state}
            t={t}
            onAddContent={store.addContent}
            onCycleStatus={store.cycleContentStatus}
            onDeleteContent={store.deleteContent}
          />
        )}

        {activeTab === 'money' && (
          <MoneyView
            state={state}
            dateKey={dateKey}
            t={t}
            onAddTransaction={store.addTransaction}
            onDeleteTransaction={store.deleteTransaction}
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
          <ResetView
            state={state}
            dateKey={dateKey}
            t={t}
            onUpdateReset={store.updateReset}
          />
        )}

        {activeTab === 'calendar' && (
          <CalendarView
            state={state}
            dateKey={dateKey}
            todayKey={todayKey}
            t={t}
            onOpenDayInToday={handleOpenDayInToday}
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
      </main>

      {settingsOpen && (
        <SettingsModal
          state={state}
          t={t}
          onUpdateSettings={store.updateSettings}
          onExportBackup={store.exportBackup}
          onImportBackup={store.importBackup}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}
