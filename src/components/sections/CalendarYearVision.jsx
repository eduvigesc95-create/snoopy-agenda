import { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  ArrowRight,
  Clock,
  Bell,
  BellRing,
  Check,
  ChevronDown,
  ChevronUp,
  CalendarPlus,
  Smartphone,
  CalendarCheck,
} from 'lucide-react';
import {
  formatDateKey,
  parseDateKey,
  getDayRecord,
  computeDayProgress,
} from '../../store/useAgendaStore';
import { SPRITES, resolveSprite } from '../../assets/sprites';
import { downloadPhoneCalendarAlarm } from '../../utils/calendarExport';

function sortTodosByTime(todos) {
  return [...todos].sort((a, b) => {
    if (a.time && b.time) return a.time.localeCompare(b.time);
    if (a.time) return -1;
    if (b.time) return 1;
    return 0;
  });
}

/* ===================== CALENDAR VIEW ===================== */
export function CalendarView({
  state,
  dateKey,
  todayKey,
  t,
  onOpenDayInToday,
  onAddTodo,
  onToggleTodo,
  onDeleteTodo,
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
  const s = t.sections.calendar;
  const isEs = state.lang === 'es';
  const initialDt = parseDateKey(dateKey);
  const [viewYear, setViewYear] = useState(initialDt.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDt.getMonth());
  const [selectedKey, setSelectedKey] = useState(dateKey);

  // Collapsible / openable day editor menu state
  const [menuOpen, setMenuOpen] = useState(true);
  const [kind, setKind] = useState('activity'); // 'activity' | 'task'
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [time, setTime] = useState('');
  const [reminder, setReminder] = useState(false);
  const [reminderBefore, setReminderBefore] = useState(0);
  const [savedFeedback, setSavedFeedback] = useState('');

  const yearChoices = Array.from({ length: 11 }, (_, idx) => new Date().getFullYear() - 2 + idx);
  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(formatDateKey(new Date(viewYear, viewMonth, d)));
  }

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const jumpToToday = () => {
    const dt = parseDateKey(todayKey);
    setViewYear(dt.getFullYear());
    setViewMonth(dt.getMonth());
    setSelectedKey(todayKey);
    setMenuOpen(true);
  };

  const handleSelectDay = (cellKey) => {
    setSelectedKey(cellKey);
    setMenuOpen(true);
    setSavedFeedback('');
  };

  const handleToggleReminder = async (checked) => {
    setReminder(checked);
    if (checked && !time) {
      // Suggest a convenient default time (next full hour)
      const nextHour = (new Date().getHours() + 1) % 24;
      setTime(`${String(nextHour).padStart(2, '0')}:00`);
    }
    if (checked && notificationPermission === 'default') {
      await onRequestNotificationPermission();
    }
  };

  const handleAddActivity = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddTodo(selectedKey, {
      text: title.trim(),
      notes: notes.trim(),
      time,
      kind,
      tag: kind === 'activity' ? (isEs ? 'Actividad' : 'Activity') : isEs ? 'Pendiente' : 'Task',
      reminder,
      reminderMinutesBefore: reminder ? Number(reminderBefore) : 0,
    });
    setTitle('');
    setNotes('');
    setTime('');
    setReminder(false);
    setReminderBefore(0);
    setSavedFeedback(isEs ? '¡Agregado al día y a tu checklist!' : 'Added to this day & checklist!');
    setTimeout(() => setSavedFeedback(''), 2600);
  };

  const selRec = getDayRecord(state.days, selectedKey);
  const selProg = computeDayProgress(selRec);
  const selDateObj = parseDateKey(selectedKey);
  const selFormatted = `${t.days[selDateObj.getDay()]}, ${selDateObj.getDate()} ${t.months[selDateObj.getMonth()]} ${selDateObj.getFullYear()}`;
  const sortedTodos = sortTodosByTime(selRec.todos);

  return (
    <div className="section-page">
      <div className="page-header">
        <div>
          <h1>
            {s.title} · {t.months[viewMonth]} / {viewYear}
          </h1>
          <p>{s.sub}</p>
        </div>
        <img src={SPRITES.letters} alt="Snoopy calendario" className="page-header-sprite" />
      </div>

      <div className="calendar-split">
        {/* Left: Month / Year Selector & Day Grid */}
        <section className="glass-card">
          <div className="cal-toolbar">
            <button
              type="button"
              id="cal-prev-month"
              className="hero-date-btn"
              onClick={prevMonth}
              aria-label="Mes anterior"
            >
              <ChevronLeft size={18} />
            </button>

            <div className="cal-month-year-selectors">
              <select
                id="cal-select-month"
                className="cal-select"
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
                aria-label={isEs ? 'Mes' : 'Month'}
              >
                {t.months.map((mName, idx) => (
                  <option key={mName} value={idx}>
                    {mName}
                  </option>
                ))}
              </select>
              <span className="cal-slash">/</span>
              <select
                id="cal-select-year"
                className="cal-select"
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                aria-label={isEs ? 'Año' : 'Year'}
              >
                {yearChoices.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button type="button" className="btn-soft cal-today-btn" onClick={jumpToToday}>
                {t.nav.today}
              </button>
              <button
                type="button"
                id="cal-next-month"
                className="hero-date-btn"
                onClick={nextMonth}
                aria-label="Mes siguiente"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>

          <div className="cal-grid">
            {t.daysShort.map((d) => (
              <div key={d} className="cal-dow">
                {d}
              </div>
            ))}
            {cells.map((cellKey, idx) => {
              if (!cellKey) return <div key={`e-${idx}`} className="cal-cell is-empty" />;
              const rec = state.days[cellKey];
              const todos = rec?.todos || [];
              const count = todos.length + (rec?.priority?.text ? 1 : 0);
              const hasReminder = todos.some((item) => item.reminder && !item.done);
              const prog = rec ? computeDayProgress(rec) : { pct: 0, total: 0 };

              return (
                <button
                  key={cellKey}
                  type="button"
                  id={`cal-day-${cellKey}`}
                  className={`cal-cell ${cellKey === todayKey ? 'is-today' : ''} ${cellKey === selectedKey ? 'is-selected' : ''}`}
                  onClick={() => handleSelectDay(cellKey)}
                >
                  <div className="cal-cell-top">
                    <strong style={{ fontSize: '0.86rem' }}>{Number(cellKey.slice(8))}</strong>
                    {hasReminder && (
                      <Bell
                        size={11}
                        className="cal-bell-icon"
                        aria-label="Tiene recordatorio"
                      />
                    )}
                  </div>
                  <div className="cal-cell-bottom">
                    <div className="cal-dots">
                      {Array.from({ length: Math.min(4, count) }).map((_, i) => (
                        <span key={i} className="cal-dot" />
                      ))}
                    </div>
                    {prog.total > 0 && prog.pct === 100 && (
                      <span className="cal-done-mini" title="100%">✓</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right: Selected Day Panel + Expandable Activity/Task & Reminder Menu */}
        <section className="glass-card cal-day-panel">
          <div className="cal-day-header">
            <div>
              <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.08rem', display: 'block' }}>
                {selFormatted}
              </strong>
              <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                {selProg.total > 0
                  ? t.stepsDone(selProg.done, selProg.total)
                  : t.nothingPlanned}
              </span>
            </div>
            <span className="task-tag">{selProg.pct}%</span>
          </div>

          {/* Toggleable Dropdown Menu with Writing Box, Time & Reminder */}
          <div className="cal-editor-accordion">
            <button
              type="button"
              id="btn-toggle-cal-menu"
              className="cal-editor-toggle"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <CalendarPlus size={16} />
                {isEs ? 'Agregar actividad o tarea a este día' : 'Add activity or task for this day'}
              </span>
              {menuOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {menuOpen && (
              <form
                id="cal-editor-form"
                className="cal-editor-body"
                onSubmit={handleAddActivity}
              >
                {/* Kind Switcher */}
                <div className="cal-kind-tabs">
                  <button
                    type="button"
                    className={`cal-kind-btn ${kind === 'activity' ? 'active' : ''}`}
                    onClick={() => setKind('activity')}
                  >
                    {isEs ? '📌 Actividad' : '📌 Activity'}
                  </button>
                  <button
                    type="button"
                    className={`cal-kind-btn ${kind === 'task' ? 'active' : ''}`}
                    onClick={() => setKind('task')}
                  >
                    {isEs ? '✅ Tarea pendiente' : '✅ Pending task'}
                  </button>
                </div>

                {/* Title Input */}
                <input
                  id="cal-input-title"
                  type="text"
                  className="pill-input"
                  placeholder={
                    isEs
                      ? 'Título (ej. Cita médica, estudiar, gimnasio)...'
                      : 'Title (e.g. Doctor visit, study, gym)...'
                  }
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />

                {/* Writing Box (Recuadro para escribir notas/detalles) */}
                <textarea
                  id="cal-input-notes"
                  className="cal-notes-box"
                  placeholder={
                    isEs
                      ? 'Escribe aquí notas, detalles o pasos adicionales (opcional)...'
                      : 'Write notes, details, or steps here (optional)...'
                  }
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                />

                {/* Time & Reminder Row */}
                <div className="cal-time-row">
                  <label className="cal-time-field" htmlFor="cal-input-time">
                    <Clock size={15} />
                    <span>{isEs ? 'Hora' : 'Time'}</span>
                    <input
                      id="cal-input-time"
                      type="time"
                      className="cal-time-input"
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                    />
                  </label>

                  <label className="cal-reminder-check" htmlFor="cal-check-reminder">
                    <input
                      id="cal-check-reminder"
                      type="checkbox"
                      checked={reminder}
                      onChange={(e) => handleToggleReminder(e.target.checked)}
                    />
                    <Bell size={14} />
                    <span>{isEs ? 'Recordatorio' : 'Reminder'}</span>
                  </label>
                </div>

                {/* Reminder Timing & Browser Notification Controls */}
                {reminder && (
                  <div className="cal-reminder-options">
                    <div className="cal-reminder-top">
                      <span style={{ fontSize: '0.78rem', fontWeight: 600 }}>
                        {isEs ? 'Avisar:' : 'Notify:'}
                      </span>
                      <select
                        id="cal-select-reminder-before"
                        className="cal-mini-select"
                        value={reminderBefore}
                        onChange={(e) => setReminderBefore(Number(e.target.value))}
                      >
                        <option value={0}>
                          {isEs ? 'A la hora exacta' : 'At exact time'}
                        </option>
                        <option value={10}>
                          {isEs ? '10 min antes' : '10 min before'}
                        </option>
                        <option value={30}>
                          {isEs ? '30 min antes' : '30 min before'}
                        </option>
                      </select>
                      <button
                        type="button"
                        id="btn-test-notification"
                        className="btn-soft cal-test-btn"
                        onClick={onTestReminder}
                      >
                        <BellRing size={13} />
                        {isEs ? 'Probar ahora' : 'Test now'}
                      </button>
                      {vapidConfigured && (
                        <button
                          type="button"
                          id="btn-test-closed-app"
                          className="btn-soft cal-test-btn"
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
                    {isIosInstallNeeded ? (
                      <span style={{ fontSize: '0.75rem', color: 'var(--accent-text)', lineHeight: 1.4 }}>
                        📱{' '}
                        {isEs
                          ? 'En iPhone: pulsa Compartir → "Agregar a pantalla de inicio" y abre la app desde ahí para recibir notificaciones incluso cerrada.'
                          : 'On iPhone: tap Share → "Add to Home Screen" and open from there for background phone notifications.'}
                      </span>
                    ) : notificationPermission === 'default' ? (
                      <button
                        type="button"
                        className="cal-perm-link"
                        onClick={onRequestNotificationPermission}
                      >
                        <Smartphone size={12} style={{ verticalAlign: -2, marginRight: 4 }} />
                        {isEs
                          ? 'Activar notificaciones en segundo plano en mi tlf'
                          : 'Enable background phone notifications'}
                      </button>
                    ) : notificationPermission === 'denied' ? (
                      <span style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
                        {isEs
                          ? 'Notificaciones bloqueadas en el navegador — actívalas en Ajustes del sitio (candado de la barra) o usa 📅 para alarma en tu calendario.'
                          : 'Notifications blocked in browser settings — enable in Site Settings or use 📅 for phone calendar alarm.'}
                      </span>
                    ) : pushReady && scheduledReady ? (
                      <span style={{ fontSize: '0.74rem', fontWeight: 600, color: '#2b8a5b' }}>
                        ✅{' '}
                        {isEs
                          ? 'Push en segundo plano activo (llega aunque cierres la app).'
                          : 'Background Push active (arrives even when app is closed).'}
                      </span>
                    ) : pushReady && !scheduledReady ? (
                      <span style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
                        ⚡{' '}
                        {isEs
                          ? 'Push conectado. Agrega QSTASH_TOKEN en Vercel para entregas programadas con la app cerrada.'
                          : 'Push connected. Add QSTASH_TOKEN in Vercel for scheduled closed-app delivery.'}
                      </span>
                    ) : !vapidConfigured ? (
                      <span style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
                        ☁️{' '}
                        {isEs
                          ? 'Para notificaciones con la app cerrada, configura VAPID y QSTASH_TOKEN en Vercel (o usa 📅 para alarma nativa).'
                          : 'For closed-app notifications, add VAPID & QSTASH_TOKEN in Vercel (or use 📅 for native alarm).'}
                      </span>
                    ) : null}
                    {notificationStatus && (
                      <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#2b8a5b' }}>
                        {notificationStatus}
                      </span>
                    )}
                  </div>
                )}

                <button type="submit" id="btn-cal-save" className="btn-primary" style={{ width: '100%' }}>
                  <Plus size={16} />
                  {isEs ? 'Guardar en este día' : 'Save to this day'}
                </button>

                {savedFeedback && (
                  <span className="cal-saved-msg">{savedFeedback}</span>
                )}
              </form>
            )}
          </div>

          {/* Day's Activities & Pending Tasks Checklist */}
          <div className="cal-day-items">
            {selRec.priority?.text && (
              <div className="priority-active-box">
                <span className="task-text">⭐ {selRec.priority.text}</span>
              </div>
            )}

            {sortedTodos.length === 0 && !selRec.priority?.text ? (
              <p style={{ color: 'var(--ink-muted)', fontSize: '0.86rem', margin: '4px 0' }}>
                {isEs
                  ? 'No hay actividades ni tareas para este día todavía.'
                  : 'No activities or tasks scheduled for this day yet.'}
              </p>
            ) : (
              <div className="task-list">
                {sortedTodos.map((item) => (
                  <div key={item.id} className={`task-row cal-task-item ${item.done ? 'done' : ''}`}>
                    <button
                      type="button"
                      className={`check-circle ${item.done ? 'checked' : ''}`}
                      onClick={() => onToggleTodo(selectedKey, item.id)}
                      aria-label={item.text}
                    >
                      {item.done && <Check size={14} strokeWidth={3} />}
                    </button>
                    <div className="cal-task-content">
                      <div className="cal-task-top">
                        <span className="task-text">{item.text}</span>
                      </div>
                      {(item.time || item.reminder || item.tag) && (
                        <div className="task-meta-pills">
                          {item.time && (
                            <span className="meta-pill meta-time">
                              <Clock size={11} /> {item.time}
                            </span>
                          )}
                          {item.reminder && (
                            <span className="meta-pill meta-bell">
                              <Bell size={11} /> {isEs ? 'Recordatorio' : 'Reminder'}
                            </span>
                          )}
                          {item.tag && <span className="task-tag">{item.tag}</span>}
                        </div>
                      )}
                      {item.notes && <p className="task-notes-preview">{item.notes}</p>}
                    </div>
                    {item.time && (
                      <button
                        type="button"
                        className="icon-mini-btn"
                        onClick={() =>
                          downloadPhoneCalendarAlarm({
                            dateKey: selectedKey,
                            title: item.text,
                            notes: item.notes,
                            time: item.time,
                            minutesBefore: item.reminderMinutesBefore,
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
                    )}
                    <button
                      type="button"
                      className="delete-btn"
                      onClick={() => onDeleteTodo(selectedKey, item.id)}
                      aria-label="Eliminar"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            className="btn-soft"
            style={{ width: '100%', marginTop: 'auto' }}
            onClick={() => onOpenDayInToday(selectedKey)}
          >
            {s.goToDay} <ArrowRight size={15} />
          </button>
        </section>
      </div>
    </div>
  );
}

/* ===================== YEAR IN PIXELS VIEW ===================== */
const MOOD_COLORS = {
  happy: '#F59E0B',
  loved: '#EC4899',
  calm: '#60A5FA',
  tired: '#A78BFA',
  stressed: '#94A3B8',
};

export function YearView({ state, t, onOpenDayInToday }) {
  const s = t.sections.year;

  return (
    <div className="section-page">
      <div className="page-header">
        <div>
          <h1>
            {s.title} · {state.year}
          </h1>
          <p>{s.sub}</p>
        </div>
        <img src={SPRITES.surfer} alt="Snoopy año" className="page-header-sprite" />
      </div>

      <section className="glass-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <strong style={{ fontSize: '0.9rem' }}>{s.moodLegend}</strong>
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
          <span>🟡 {state.lang === 'es' ? 'Feliz' : 'Happy'}</span>
          <span>🩷 {state.lang === 'es' ? 'Agradecido' : 'Loved'}</span>
          <span>🔵 {state.lang === 'es' ? 'Tranquilo' : 'Calm'}</span>
          <span>🟣 {state.lang === 'es' ? 'Cansado' : 'Tired'}</span>
          <span>⚪ {state.lang === 'es' ? 'Abrumado' : 'Stressed'}</span>
        </div>
      </section>

      <div className="year-months-grid">
        {t.months.map((mName, monthIdx) => {
          const daysCount = new Date(state.year, monthIdx + 1, 0).getDate();
          return (
            <div key={mName} className="mini-month-card">
              <h3>{mName}</h3>
              <div className="mini-month-dots">
                {Array.from({ length: daysCount }, (_, dIdx) => {
                  const key = formatDateKey(new Date(state.year, monthIdx, dIdx + 1));
                  const rec = state.days[key];
                  const prog = rec ? computeDayProgress(rec) : { pct: 0 };
                  let bg = 'rgba(150, 130, 155, 0.16)';
                  if (rec?.mood && MOOD_COLORS[rec.mood]) {
                    bg = MOOD_COLORS[rec.mood];
                  } else if (prog.pct > 0) {
                    bg = 'var(--accent)';
                  }
                  return (
                    <button
                      key={key}
                      type="button"
                      className="year-pixel"
                      style={{ background: bg, opacity: prog.pct > 0 && !rec?.mood ? Math.max(0.35, prog.pct / 100) : 1 }}
                      title={`${key} (${prog.pct}%)`}
                      onClick={() => onOpenDayInToday(key)}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ===================== VISION BOARD VIEW ===================== */
const CARD_TINTS = ['#FCE4EE', '#FFF3D6', '#E9E5FF', '#E0F2FE', '#E6F7EE', '#FDECE1'];
const STICKER_CHOICES = [
  'heart',
  'spa',
  'glasses',
  'letters',
  'studio',
  'water',
  'sleepy',
  'soda',
  'fire',
  'curious',
  'walk',
  'matcha',
  'cloud',
  'peach',
  'lemon',
  'stargazer',
];

export function VisionView({ state, t, onAddVision, onDeleteVision }) {
  const s = t.sections.vision;
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [color, setColor] = useState(CARD_TINTS[0]);
  const [sprite, setSprite] = useState(STICKER_CHOICES[0]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddVision({
      title: title.trim(),
      note: note.trim(),
      imageUrl: imageUrl.trim() || undefined,
      color,
      sprite: imageUrl.trim() ? undefined : sprite,
    });
    setTitle('');
    setNote('');
    setImageUrl('');
  };

  return (
    <div className="section-page">
      <div className="page-header">
        <div>
          <h1>{s.title}</h1>
          <p>{s.sub}</p>
        </div>
        <img src={SPRITES.painter} alt="Snoopy vision board" className="page-header-sprite" />
      </div>

      <section className="glass-card">
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="inline-form" style={{ flexWrap: 'wrap' }}>
            <input
              type="text"
              className="pill-input"
              placeholder={s.addTitle}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <input
              type="text"
              className="pill-input"
              placeholder={s.addNote}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <input
              type="url"
              className="pill-input"
              placeholder={s.addImg}
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              {CARD_TINTS.map((tint) => (
                <button
                  key={tint}
                  type="button"
                  onClick={() => setColor(tint)}
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    background: tint,
                    border: color === tint ? '2.5px solid var(--accent)' : '1.5px solid rgba(0,0,0,0.12)',
                  }}
                  aria-label={tint}
                />
              ))}
              <span style={{ width: 1, height: 20, background: 'var(--surface-border)', margin: '0 4px' }} />
              {STICKER_CHOICES.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setSprite(st)}
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    background: '#fff',
                    padding: 3,
                    border: sprite === st ? '2px solid var(--accent)' : '1px solid var(--surface-border)',
                  }}
                >
                  <img src={SPRITES[st]} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                </button>
              ))}
            </div>
            <button type="submit" className="btn-primary">
              <Plus size={16} /> {s.addBtn}
            </button>
          </div>
        </form>
      </section>

      <div className="vision-grid">
        {state.visionItems.map((card) => (
          <article key={card.id} className="vision-card" style={{ background: card.color || '#FFF5F9' }}>
            <button
              type="button"
              className="delete-btn"
              style={{ position: 'absolute', top: 10, right: 10 }}
              onClick={() => onDeleteVision(card.id)}
              aria-label="Eliminar tarjeta"
            >
              <Trash2 size={15} />
            </button>
            {card.imageUrl ? (
              <img src={card.imageUrl} alt={card.title} className="vision-card-img" />
            ) : (
              card.sprite && <img src={resolveSprite(card.sprite)} alt={card.title} className="vision-card-sprite" />
            )}
            <h3>{card.title}</h3>
            {card.note && <p>{card.note}</p>}
          </article>
        ))}
      </div>
    </div>
  );
}
