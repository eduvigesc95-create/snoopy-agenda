import { useState } from 'react';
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
} from 'lucide-react';
import MountainScene from './MountainScene';
import { COMPANIONS } from '../data/themes';
import { SPRITES } from '../assets/sprites';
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
  resolvedSky,
  companion,
  sky,
  t,
  onUpdateSettings,
  onSetPriority,
  onTogglePriority,
  onAddTodo,
  onToggleTodo,
  onDeleteTodo,
  onGoToReset,
  onOpenSettings,
}) {
  const [editingWord, setEditingWord] = useState(false);
  const [wordDraft, setWordDraft] = useState(state.wordOfYear);
  const [priorityDraft, setPriorityDraft] = useState('');
  const [editingPriority, setEditingPriority] = useState(false);
  const [todoDraft, setTodoDraft] = useState('');
  const [whenTarget, setWhenTarget] = useState('today');

  const dateObj = parseDateKey(dateKey);
  const formattedDate =
    state.lang === 'es'
      ? `${t.days[dateObj.getDay()]}, ${dateObj.getDate()} ${t.months[dateObj.getMonth()]} ${dateObj.getFullYear()}`
      : `${t.days[dateObj.getDay()]}, ${dateObj.getDate()} ${t.months[dateObj.getMonth()]} ${dateObj.getFullYear()}`;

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
    onAddTodo(targetDate, todoDraft, tag);
    setTodoDraft('');
  };

  const greetingText = t.greetings[resolvedSky] || t.greetings.day;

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

            {/* Companion / Theme Selector (Amor / Clásico / Música) */}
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
        />
      </section>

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

        {/* Quick Add */}
        <section className="glass-card">
          <h2 className="card-title">{t.quickAdd}</h2>
          <form className="inline-form" onSubmit={handleSubmitTodo}>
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
          </form>
        </section>
      </div>

      {/* Today's Task List */}
      <section className="glass-card">
        <h2 className="card-title">
          <span>{t.tasksTitle}</span>
          <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--ink-muted)' }}>
            {progress.total > 0 ? t.stepsDone(progress.done, progress.total) : '0'}
          </span>
        </h2>

        {dayRecord.todos.length === 0 ? (
          <div className="empty-state">
            <img src={SPRITES.balloon} alt="Snoopy globo" />
            <span>{t.noTasksYet}</span>
          </div>
        ) : (
          <div className="task-list">
            {dayRecord.todos.map((todo) => (
              <div key={todo.id} className={`task-row ${todo.done ? 'done' : ''}`}>
                <button
                  type="button"
                  className={`check-circle ${todo.done ? 'checked' : ''}`}
                  onClick={() => onToggleTodo(dateKey, todo.id)}
                  aria-label={todo.text}
                >
                  {todo.done && <Check size={14} strokeWidth={3} />}
                </button>
                <span className="task-text">{todo.text}</span>
                {todo.tag && <span className="task-tag">{todo.tag}</span>}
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
