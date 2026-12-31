import { useState, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pencil,
  Flame,
  Sunrise,
  Sun,
  Sunset,
  Moon,
  Check,
  Trash2,
  Star,
  Clock,
  Bell,
  BellRing,
  CalendarDays,
  ListChecks,
  Smartphone,
  CalendarCheck,
} from 'lucide-react';
import MountainScene from './MountainScene';
import { COMPANIONS, getGreetingPeriod } from '../data/themes';
import { SPRITES } from '../assets/sprites';
import { downloadPhoneCalendarAlarm } from '../utils/calendarExport';
import {
  parseDateKey,
  shiftDateKey,
  computeDayProgress,
} from '../store/useAgendaStore';

const SKY_OPTIONS = [
  { id: 'auto', icon: null },
  { id: 'dawn', icon: Sunrise },
  { id: 'day', icon: Sun },
  { id: 'sunset', icon: Sunset },
  { id: 'night', icon: Moon },
];

export default function TodayView({
  state,
  dateKey,
  onChangeDateKey,
  dayRecord,
  streak,
  level,
  companion,
  sky,
  t,
  onUpdateSettings,
  onSetPriority,
  onTogglePriority,
  onAddTodo,
  onUpdateTodo,
  onToggleTodo,
  onDeleteTodo,
  onGoToReset,
  onGoToCalendar,
  onOpenSettings,
  notificationPermission,
  isIosInstallNeeded,
  notificationStatus,
  pushReady,
  vapidConfigured,
  scheduledReady,
  bgTestPending,
  onRequestNotificationPermission,
  onTestReminder,
  onTestClosedApp,
}) {
  const isEs = state.lang === 'es';
  const [editingWord, setEditingWord] = useState(false);
  const [wordDraft, setWordDraft] = useState(state.wordOfYear);
  const [priorityDraft, setPriorityDraft] = useState('');
  const [editingPriority, setEditingPriority] = useState(false);

  // Quick add with optional time & reminder
  const [todoDraft, setTodoDraft] = useState('');
  const [whenTarget, setWhenTarget] = useState('today');
  const [quickTime, setQuickTime] = useState('');
  const [quickReminder, setQuickReminder] = useState(false);

  // Checklist filter: 'all' | 'pending' | 'reminders' | 'done'
  const [checklistFilter, setChecklistFilter] = useState('all');

  const dateObj = parseDateKey(dateKey);
  const formattedDate = `${t.days[dateObj.getDay()]}, ${dateObj.getDate()} ${t.months[dateObj.getMonth()]} ${dateObj.getFullYear()}`;
  const currentMonthName = t.months[dateObj.getMonth()];
  const nextMonthName = t.months[(dateObj.getMonth() + 1) % 12];

  const progress = computeDayProgress(dayRecord);
  const ringRadius = 19;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - progress.pct / 100);

  const handleSaveWord = (e) => {
    e.preventDefault();
    if (wordDraft.trim()) {
      onUpdateSettings({ wordOfYear: wordDraft.trim() });
    }
    setEditingWord(false);
  };

  const handleSubmitPriority = (e) => {
    e.preventDefault();
    if (!priorityDraft.trim()) return;
    onSetPriority(dateKey, priorityDraft);
    setPriorityDraft('');
    setEditingPriority(false);
  };

  const handleToggleQuickReminder = async (checked) => {
    setQuickReminder(checked);
    if (checked && !quickTime) {
      const nextHour = (new Date().getHours() + 1) % 24;
      setQuickTime(`${String(nextHour).padStart(2, '0')}:00`);
    }
    if (checked && notificationPermission === 'default') {
      await onRequestNotificationPermission();
    }
  };

  const handleSubmitTodo = (e) => {
    e.preventDefault();
    if (!todoDraft.trim()) return;
    let targetDate = dateKey;
    let tag = '';
    if (whenTarget === 'tomorrow') {
      targetDate = shiftDateKey(dateKey, 1);
      tag = t.whenOptions.tomorrow;
    } else if (whenTarget === 'week') {
      tag = t.whenOptions.week;
    }
    onAddTodo(targetDate, {
      text: todoDraft,
      tag,
      time: quickTime,
      reminder: quickReminder,
      kind: quickTime ? 'activity' : 'task',
    });
    setTodoDraft('');
    setQuickTime('');
    setQuickReminder(false);
  };

  const [greetingPeriod, setGreetingPeriod] = useState(() => getGreetingPeriod());

  useEffect(() => {
    const syncGreeting = () => setGreetingPeriod(getGreetingPeriod());
    const interval = setInterval(syncGreeting, 60 * 1000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') syncGreeting();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  const greetingText = t.greetings[greetingPeriod] || t.greetings.morning;

  // Sort checklist items: timed items chronologically first, then untimed
  const sortedTodos = [...dayRecord.todos].sort((a, b) => {
    if (a.time && b.time) return a.time.localeCompare(b.time);
    if (a.time) return -1;
    if (b.time) return 1;
    return 0;
  });

  const activeReminders = sortedTodos.filter((item) => item.reminder && !item.done);

  const filteredTodos = sortedTodos.filter((item) => {
    if (checklistFilter === 'pending') return !item.done;
    if (checklistFilter === 'done') return item.done;
    if (checklistFilter === 'reminders') return Boolean(item.reminder);
    return true;
  });

  return (
    <div className="today-wrapper">
      {/* Scenic Hero Stage */}
      <section className="hero-stage" aria-label="Resumen diario">
        <div className="hero-top-grid">
          {/* Left: Date switcher, editorial greeting, Word of Year */}
          <div className="hero-left">
            <div className="hero-date-row">
              <button
                type="button"
                id="btn-prev-day"
                className="hero-date-btn"
                onClick={() => onChangeDateKey(shiftDateKey(dateKey, -1))}
                aria-label="Día anterior"
              >
                <ChevronLeft size={16} />
              </button>
              <span>{formattedDate}</span>
              <button
                type="button"
                id="btn-next-day"
                className="hero-date-btn"
                onClick={() => onChangeDateKey(shiftDateKey(dateKey, 1))}
                aria-label="Día siguiente"
              >
                <ChevronRight size={16} />
              </button>
            </div>

            <h1 className="hero-greeting">
              {greetingText},{' '}
              <span
                className="hero-name-editable"
                onClick={onOpenSettings}
                title={t.settingsTitle}
              >
                {state.userName}
              </span>
            </h1>

            <div className="hero-word-row">
              <span>
                {t.wordFor} {state.year} {t.is}
              </span>
              {editingWord ? (
                <form onSubmit={handleSaveWord} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="text"
                    className="hero-word-input"
                    value={wordDraft}
                    onChange={(e) => setWordDraft(e.target.value)}
                    onBlur={handleSaveWord}
                    autoFocus
                    maxLength={28}
                  />
                </form>
              ) : (
                <>
                  <span
                    className="hero-word-accent"
                    onClick={() => {
                      setWordDraft(state.wordOfYear);
                      setEditingWord(true);
                    }}
                  >
                    {state.wordOfYear}
                  </span>
                  <button
                    type="button"
                    className="hero-word-edit-btn"
                    onClick={() => {
                      setWordDraft(state.wordOfYear);
                      setEditingWord(true);
                    }}
                    aria-label="Editar palabra del año"
                  >
                    <Pencil size={13} />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Right: Gamification pills, progress ring, sky & companion toggles */}
          <div className="hero-right">
            <div className="stats-pills-row">
              <div className="glass-pill">
                <Flame size={15} color="#EE6C2C" fill="#FFAA4C" />
                <strong>{streak}</strong>
                <span>{streak === 1 ? t.streakSingle : t.streak}</span>
              </div>
              <div className="glass-pill">
                <strong>{state.points}</strong>
                <span>{t.points}</span>
              </div>
              <div className="glass-pill">
                <span>{t.level}</span>
                <strong>{level}</strong>
              </div>
            </div>

            <div className="progress-summary-card">
              <div className="ring-wrap">
                <svg width="48" height="48" viewBox="0 0 48 48">
                  <circle
                    cx="24"
                    cy="24"
                    r={ringRadius}
                    fill="none"
                    stroke="var(--accent-soft)"
                    strokeWidth="4.5"
                  />
                  <circle
                    cx="24"
                    cy="24"
                    r={ringRadius}
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringDashOffset}
                    style={{ transition: 'stroke-dashoffset 0.5s ease' }}
                  />
                </svg>
                <span className="ring-label">{progress.pct}%</span>
              </div>
              <div className="progress-summary-text">
                <strong>
                  {progress.total === 0
                    ? t.nothingPlanned
                    : progress.pct === 100
                      ? t.allDone
                      : `${progress.pct}%`}
                </strong>
                <span>
                  {progress.total === 0
                    ? t.addFirstStep
                    : t.stepsDone(progress.done, progress.total)}
                </span>
              </div>
            </div>

            {/* Sky / Time-of-day selector */}
            <div className="sky-selector" role="group" aria-label="Ambiente del cielo">
              {SKY_OPTIONS.map(({ id, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  id={`sky-${id}`}
                  className={`sky-btn ${state.skyMode === id ? 'active' : ''}`}
                  onClick={() => onUpdateSettings({ skyMode: id })}
                  title={id}
                >
                  {Icon ? <Icon size={15} /> : t.auto}
                </button>
              ))}
            </div>

            {/* Companion / Theme Selector */}
            <div className="companion-selector" role="group" aria-label="Estilo Snoopy">
              {Object.values(COMPANIONS).map((comp) => (
                <button
                  key={comp.id}
                  type="button"
                  id={`companion-${comp.id}`}
                  className={`companion-btn ${state.companion === comp.id ? 'active' : ''}`}
                  onClick={() => onUpdateSettings({ companion: comp.id })}
                >
                  <img
                    src={comp.sprite}
                    alt={comp.name[state.lang]}
                    className="companion-thumb"
                  />
                  <span>{comp.name[state.lang]}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Interactive Snoopy Mountain Climb */}
        <MountainScene
          progressPct={progress.pct}
          companion={companion}
          sky={sky}
          lang={state.lang}
        />
      </section>

      {/* Active Reminders Strip on Main Screen (when scheduled from Calendar or Quick Add) */}
      {activeReminders.length > 0 && (
        <section className="glass-card reminders-strip" aria-label="Recordatorios de hoy">
          <div className="reminders-strip-head">
            <span className="reminders-strip-title">
              <BellRing size={16} />
              {isEs ? 'Recordatorios programados hoy' : "Today's reminders"}
            </span>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {notificationPermission !== 'granted' && !isIosInstallNeeded && (
                <button
                  type="button"
                  id="btn-enable-phone-notifs"
                  className="btn-primary"
                  style={{ padding: '6px 13px', fontSize: '0.76rem' }}
                  onClick={onRequestNotificationPermission}
                >
                  <Smartphone size={13} />
                  {isEs ? 'Activar en mi tlf' : 'Enable on phone'}
                </button>
              )}
              <button
                type="button"
                className="btn-soft"
                style={{ padding: '6px 12px', fontSize: '0.76rem' }}
                onClick={onTestReminder}
              >
                <BellRing size={13} />
                {isEs ? 'Probar ahora' : 'Test now'}
              </button>
              {vapidConfigured && (
                <button
                  type="button"
                  className="btn-soft"
                  style={{ padding: '6px 12px', fontSize: '0.76rem' }}
                  onClick={onTestClosedApp}
                  disabled={bgTestPending}
                >
                  <Smartphone size={13} />
                  {bgTestPending
                    ? isEs
                      ? 'Enviando en 10s...'
                      : 'Sending in 10s...'
                    : isEs
                      ? 'Probar app cerrada (10s)'
                      : 'Test closed app (10s)'}
                </button>
              )}
            </div>
          </div>
          {pushReady && scheduledReady && (
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#2b8a5b' }}>
              ✅{' '}
              {isEs
                ? 'Push en segundo plano activo — tus avisos llegan aunque cierres la app.'
                : 'Background Push active — alerts arrive even when app is closed.'}
            </span>
          )}
          {isIosInstallNeeded && (
            <span style={{ fontSize: '0.76rem', color: 'var(--accent-text)' }}>
              📱{' '}
              {isEs
                ? 'En iPhone: pulsa Compartir → "Agregar a pantalla de inicio" para recibir notificaciones incluso cerrada.'
                : 'On iPhone: tap Share → "Add to Home Screen" for closed-app phone notifications.'}
            </span>
          )}
          {notificationStatus && (
            <span style={{ fontSize: '0.77rem', fontWeight: 600, color: '#2b8a5b' }}>
              {notificationStatus}
            </span>
          )}
          <div className="reminders-chip-list">
            {activeReminders.map((rem) => (
              <div key={rem.id} className="reminder-pill-chip">
                {rem.time && (
                  <span className="reminder-chip-time">
                    <Clock size={12} /> {rem.time}
                  </span>
                )}
                <strong>{rem.text}</strong>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Monthly Reset Banner Card */}
      <section className="glass-card reset-banner">
        <div className="reset-banner-left">
          <img
            src={SPRITES.coffee}
            alt="Snoopy café"
            className="reset-banner-mini"
          />
          <div>
            <h2>{t.monthlyResetTitle(currentMonthName)}</h2>
            <p>{t.monthlyResetSub(nextMonthName)}</p>
          </div>
        </div>
        <button
          type="button"
          id="btn-begin-reset"
          className="btn-primary"
          onClick={onGoToReset}
        >
          {t.begin}
        </button>
      </section>

      {/* Two-Column Action Cards: Today's Priority + Quick Add */}
      <div className="today-two-col">
        {/* Today's Priority */}
        <section className="glass-card">
          <h2 className="card-title">
            <span>{t.todaysPriority}</span>
            {dayRecord.priority && !editingPriority && (
              <button
                type="button"
                className="btn-soft"
                onClick={() => {
                  setPriorityDraft(dayRecord.priority.text);
                  setEditingPriority(true);
                }}
              >
                {t.edit}
              </button>
            )}
          </h2>

          {dayRecord.priority && !editingPriority ? (
            <div className={`priority-active-box ${dayRecord.priority.done ? 'done' : ''}`}>
              <button
                type="button"
                className={`check-circle ${dayRecord.priority.done ? 'checked' : ''}`}
                onClick={() => onTogglePriority(dateKey)}
                aria-label="Completar prioridad"
              >
                {dayRecord.priority.done && <Check size={14} strokeWidth={3} />}
              </button>
              <span className="task-text">{dayRecord.priority.text}</span>
              <span className="task-tag">
                <Star size={11} style={{ marginRight: 3, verticalAlign: -1 }} />
                {t.priorityBadge}
              </span>
            </div>
          ) : (
            <form className="inline-form" onSubmit={handleSubmitPriority}>
              <input
                id="input-priority"
                type="text"
                className="pill-input"
                placeholder={t.priorityPlaceholder}
                value={priorityDraft}
                onChange={(e) => setPriorityDraft(e.target.value)}
              />
              <button type="submit" id="btn-set-priority" className="btn-primary">
                {t.set}
              </button>
            </form>
          )}
        </section>

        {/* Quick Add with Optional Time & Reminder */}
        <section className="glass-card">
          <h2 className="card-title">{t.quickAdd}</h2>
          <form onSubmit={handleSubmitTodo} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="inline-form">
              <input
                id="input-quick-todo"
                type="text"
                className="pill-input"
                placeholder={t.todoPlaceholder}
                value={todoDraft}
                onChange={(e) => setTodoDraft(e.target.value)}
              />
              <select
                id="select-todo-when"
                className="pill-select"
                value={whenTarget}
                onChange={(e) => setWhenTarget(e.target.value)}
                aria-label="Cuándo"
              >
                <option value="today">{t.whenOptions.today}</option>
                <option value="tomorrow">{t.whenOptions.tomorrow}</option>
                <option value="week">{t.whenOptions.week}</option>
              </select>
              <button type="submit" id="btn-add-todo" className="btn-primary">
                {t.add}
              </button>
            </div>
            <div className="quick-extras-row">
              <label className="quick-time-chip">
                <Clock size={13} />
                <input
                  id="input-quick-time"
                  type="time"
                  className="cal-time-input"
                  value={quickTime}
                  onChange={(e) => setQuickTime(e.target.value)}
                  aria-label={isEs ? 'Hora opcional' : 'Optional time'}
                />
              </label>
              <label className="quick-reminder-chip">
                <input
                  id="check-quick-reminder"
                  type="checkbox"
                  checked={quickReminder}
                  onChange={(e) => handleToggleQuickReminder(e.target.checked)}
                />
                <Bell size={13} />
                <span>{isEs ? 'Recordatorio' : 'Reminder'}</span>
              </label>
            </div>
          </form>
        </section>
      </div>

      {/* Main Screen Interactive Checklist (drives Snoopy climbing the mountain!) */}
      <section className="glass-card checklist-card" aria-label="Checklist del día">
        <div className="checklist-header-top">
          <div>
            <h2 className="card-title" style={{ marginBottom: 4 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <ListChecks size={19} color="var(--accent)" />
                {isEs ? 'Checklist del día' : "Today's Checklist"}
              </span>
            </h2>
            <p className="checklist-sub">
              {isEs
                ? 'Marca tus tareas y actividades realizadas para que Snoopy suba la montaña.'
                : 'Check off completed tasks and activities to help Snoopy climb the mountain.'}
            </p>
          </div>
          <button
            type="button"
            id="btn-open-calendar-from-today"
            className="btn-soft"
            onClick={onGoToCalendar}
          >
            <CalendarDays size={15} />
            {isEs ? 'Agendar en Calendario' : 'Schedule in Calendar'}
          </button>
        </div>

        {/* Live Mountain Climb Progress Bar */}
        <div className="checklist-progress-box">
          <div className="checklist-progress-labels">
            <span>
              {progress.total > 0
                ? t.stepsDone(progress.done, progress.total)
                : isEs
                  ? '0 tareas en la checklist'
                  : '0 tasks in checklist'}
            </span>
            <strong style={{ color: 'var(--accent-text)' }}>
              {progress.pct}% 🏔️
            </strong>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progress.pct}%` }} />
          </div>
        </div>

        {/* Filter Pills */}
        {dayRecord.todos.length > 0 && (
          <div className="checklist-filters" role="group">
            {[
              { id: 'all', label: isEs ? 'Todas' : 'All' },
              { id: 'pending', label: isEs ? 'Pendientes' : 'Pending' },
              { id: 'reminders', label: isEs ? '🔔 Recordatorios' : '🔔 Reminders' },
              { id: 'done', label: isEs ? 'Realizadas' : 'Completed' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                className={`checklist-filter-btn ${checklistFilter === f.id ? 'active' : ''}`}
                onClick={() => setChecklistFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}

        {dayRecord.todos.length === 0 ? (
          <div className="empty-state">
            <img src={SPRITES.balloon} alt="Snoopy globo" />
            <span>{t.noTasksYet}</span>
          </div>
        ) : filteredTodos.length === 0 ? (
          <p style={{ color: 'var(--ink-muted)', fontSize: '0.88rem', margin: '8px 0 0' }}>
            {isEs ? 'No hay elementos en este filtro.' : 'No items in this filter.'}
          </p>
        ) : (
          <div className="task-list">
            {filteredTodos.map((todo) => (
              <div key={todo.id} className={`task-row checklist-row ${todo.done ? 'done' : ''}`}>
                <button
                  type="button"
                  className={`check-circle ${todo.done ? 'checked' : ''}`}
                  onClick={() => onToggleTodo(dateKey, todo.id)}
                  aria-label={todo.text}
                >
                  {todo.done && <Check size={14} strokeWidth={3} />}
                </button>
                <div className="cal-task-content">
                  <span className="task-text">{todo.text}</span>
                  {(todo.time || todo.reminder || todo.tag) && (
                    <div className="task-meta-pills">
                      {todo.time && (
                        <span className="meta-pill meta-time">
                          <Clock size={11} /> {todo.time}
                        </span>
                      )}
                      {todo.reminder && (
                        <span className="meta-pill meta-bell">
                          <Bell size={11} /> {isEs ? 'Recordatorio' : 'Reminder'}
                        </span>
                      )}
                      {todo.tag && <span className="task-tag">{todo.tag}</span>}
                    </div>
                  )}
                  {todo.notes && <p className="task-notes-preview">{todo.notes}</p>}
                </div>

                {todo.time && !todo.done && (
                  <>
                    <button
                      type="button"
                      className="icon-mini-btn"
                      onClick={() =>
                        downloadPhoneCalendarAlarm({
                          dateKey,
                          title: todo.text,
                          notes: todo.notes,
                          time: todo.time,
                          minutesBefore: todo.reminderMinutesBefore,
                        })
                      }
                      title={
                        isEs
                          ? 'Guardar alarma en el calendario del teléfono (.ics)'
                          : 'Save alarm to phone calendar (.ics)'
                      }
                      aria-label={isEs ? 'Guardar en calendario del teléfono' : 'Save to phone calendar'}
                    >
                      <CalendarCheck size={15} />
                    </button>
                    <button
                      type="button"
                      className={`icon-mini-btn ${todo.reminder ? 'bell-active' : ''}`}
                      onClick={() =>
                        onUpdateTodo(dateKey, todo.id, {
                          reminder: !todo.reminder,
                          reminderFired: false,
                        })
                      }
                      title={
                        todo.reminder
                          ? isEs
                            ? 'Desactivar recordatorio'
                            : 'Disable reminder'
                          : isEs
                            ? 'Activar recordatorio'
                            : 'Enable reminder'
                      }
                    >
                      <Bell size={15} />
                    </button>
                  </>
                )}

                <button
                  type="button"
                  className="delete-btn"
                  onClick={() => onDeleteTodo(dateKey, todo.id)}
                  aria-label="Eliminar tarea"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
