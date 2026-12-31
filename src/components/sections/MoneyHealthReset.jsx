import { useState } from 'react';
import { Plus, Trash2, Check } from 'lucide-react';
import { SPRITES } from '../../assets/sprites';
import MoneyView from './MoneyView';

export { MoneyView };

/* ===================== HEALTH VIEW ===================== */
export function HealthView({
  state,
  dateKey,
  dayRecord,
  t,
  onUpdateDay,
  onToggleHabit,
  onAddHabit,
  onDeleteHabit,
}) {
  const s = t.sections.health;
  const [habitDraft, setHabitDraft] = useState('');

  const moods = [
    { id: 'happy', label: state.lang === 'es' ? 'Feliz' : 'Happy', sprite: SPRITES.glasses },
    { id: 'loved', label: state.lang === 'es' ? 'Agradecido' : 'Loved', sprite: SPRITES.letters },
    { id: 'calm', label: state.lang === 'es' ? 'Tranquilo' : 'Calm', sprite: SPRITES.spa },
    { id: 'tired', label: state.lang === 'es' ? 'Cansado' : 'Tired', sprite: SPRITES.sleepy },
    { id: 'stressed', label: state.lang === 'es' ? 'Abrumado' : 'Stressed', sprite: SPRITES.fire },
  ];

  const handleAddHabit = (e) => {
    e.preventDefault();
    if (!habitDraft.trim()) return;
    onAddHabit(habitDraft, '🐾');
    setHabitDraft('');
  };

  return (
    <div className="section-page">
      <div className="page-header">
        <div>
          <h1>{s.title}</h1>
          <p>{s.sub}</p>
        </div>
        <img src={SPRITES.water} alt="Snoopy hidratación y salud" className="page-header-sprite" />
      </div>

      <div className="grid-2">
        {/* Water Tracker */}
        <section className="glass-card">
          <h2 className="card-title">
            <span className="card-title-with-sprite">
              <img src={SPRITES.water} alt="" className="card-mini-sprite" />
              {s.water}
            </span>
            <span style={{ color: 'var(--accent-text)', fontSize: '0.9rem' }}>
              {dayRecord.water || 0} / 8
            </span>
          </h2>
          <div className="water-glasses">
            {Array.from({ length: 8 }, (_, idx) => {
              const filled = (dayRecord.water || 0) > idx;
              return (
                <button
                  key={idx}
                  type="button"
                  className={`water-cup ${filled ? 'filled' : ''}`}
                  onClick={() =>
                    onUpdateDay(dateKey, {
                      water: dayRecord.water === idx + 1 ? idx : idx + 1,
                    })
                  }
                  aria-label={`Vaso ${idx + 1}`}
                >
                  💧
                </button>
              );
            })}
          </div>
        </section>

        {/* Sleep Tracker */}
        <section className="glass-card">
          <h2 className="card-title">
            <span className="card-title-with-sprite">
              <img src={SPRITES.sleepy} alt="" className="card-mini-sprite" />
              {s.sleep}
            </span>
            <span style={{ color: 'var(--accent-text)', fontSize: '0.95rem' }}>
              {dayRecord.sleep ?? 7.5} h
            </span>
          </h2>
          <input
            type="range"
            min="3"
            max="12"
            step="0.5"
            value={dayRecord.sleep ?? 7.5}
            onChange={(e) => onUpdateDay(dateKey, { sleep: parseFloat(e.target.value) })}
            className="range-slider"
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: 'var(--ink-muted)', marginTop: 6 }}>
            <span>3h</span>
            <span>7.5h</span>
            <span>12h</span>
          </div>
        </section>
      </div>

      {/* Mood Picker */}
      <section className="glass-card">
        <h2 className="card-title">{s.mood}</h2>
        <div className="mood-row">
          {moods.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`mood-chip mood-chip-with-sprite ${dayRecord.mood === m.id ? 'active' : ''}`}
              onClick={() => onUpdateDay(dateKey, { mood: m.id })}
            >
              <img src={m.sprite} alt="" className="mood-chip-sprite" />
              <span>{m.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Daily Habits */}
      <section className="glass-card">
        <h2 className="card-title">{s.habits}</h2>
        <div className="task-list" style={{ marginBottom: 14 }}>
          {state.habits.map((h) => {
            const done = !!dayRecord.habitsDone?.[h.id];
            return (
              <div key={h.id} className={`task-row ${done ? 'done' : ''}`}>
                <button
                  type="button"
                  className={`check-circle ${done ? 'checked' : ''}`}
                  onClick={() => onToggleHabit(dateKey, h.id)}
                >
                  {done && <Check size={14} strokeWidth={3} />}
                </button>
                <span>{h.emoji}</span>
                <span className="task-text">{h.label}</span>
                <button type="button" className="delete-btn" onClick={() => onDeleteHabit(h.id)} aria-label="Eliminar hábito">
                  <Trash2 size={15} />
                </button>
              </div>
            );
          })}
        </div>
        <form className="inline-form" onSubmit={handleAddHabit}>
          <input
            type="text"
            className="pill-input"
            placeholder={s.addHabitPlaceholder}
            value={habitDraft}
            onChange={(e) => setHabitDraft(e.target.value)}
          />
          <button type="submit" className="btn-primary">
            <Plus size={16} /> {t.add}
          </button>
        </form>
      </section>
    </div>
  );
}

/* ===================== MONTHLY RESET VIEW ===================== */
export function ResetView({ state, dateKey, t, onUpdateReset }) {
  const s = t.sections.reset;
  const dt = parseDateKey(dateKey);
  const [selectedMonth, setSelectedMonth] = useState(dt.getMonth());
  const monthKey = `${state.year}-${String(selectedMonth + 1).padStart(2, '0')}`;
  const resetRec = state.resets?.[monthKey] || { wins: '', lessons: '', focus: '', checklist: {} };

  const ritualItems =
    state.lang === 'es'
      ? [
          { id: 'r1', label: 'Ordenar mi escritorio y notas digitales' },
          { id: 'r2', label: 'Revisar mis metas y celebrar avances' },
          { id: 'r3', label: 'Revisar gastos y ahorros del mes' },
          { id: 'r4', label: 'Definir mis 3 prioridades del próximo mes' },
          { id: 'r5', label: 'Tomarme un café o té en calma con Snoopy ☕' },
        ]
      : [
          { id: 'r1', label: 'Tidy desk and digital workspace' },
          { id: 'r2', label: 'Review goals and celebrate progress' },
          { id: 'r3', label: 'Check monthly budget and savings' },
          { id: 'r4', label: 'Choose top 3 priorities for next month' },
          { id: 'r5', label: 'Enjoy a calm coffee or tea moment ☕' },
        ];

  return (
    <div className="section-page">
      <div className="page-header">
        <div>
          <h1>
            {s.title} · {t.months[selectedMonth]}
          </h1>
          <p>{s.sub}</p>
        </div>
        <img src={SPRITES.spa} alt="Snoopy reset spa" className="page-header-sprite" />
      </div>

      {/* Month Pill Bar */}
      <div className="mood-row">
        {t.months.map((mName, idx) => (
          <button
            key={mName}
            type="button"
            className={`mood-chip ${selectedMonth === idx ? 'active' : ''}`}
            onClick={() => setSelectedMonth(idx)}
          >
            {mName.slice(0, 3)}
          </button>
        ))}
      </div>

      <div className="grid-2">
        <section className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field-group">
            <label>{s.wins}</label>
            <textarea
              className="soft-textarea"
              value={resetRec.wins}
              onChange={(e) => onUpdateReset(monthKey, { wins: e.target.value })}
              placeholder="..."
            />
          </div>
          <div className="field-group">
            <label>{s.lessons}</label>
            <textarea
              className="soft-textarea"
              value={resetRec.lessons}
              onChange={(e) => onUpdateReset(monthKey, { lessons: e.target.value })}
              placeholder="..."
            />
          </div>
          <div className="field-group">
            <label>{s.focus}</label>
            <textarea
              className="soft-textarea"
              value={resetRec.focus}
              onChange={(e) => onUpdateReset(monthKey, { focus: e.target.value })}
              placeholder="..."
            />
          </div>
        </section>

        <section className="glass-card">
          <h2 className="card-title">{s.checklist}</h2>
          <div className="task-list">
            {ritualItems.map((item) => {
              const checked = !!resetRec.checklist?.[item.id];
              return (
                <div key={item.id} className={`task-row ${checked ? 'done' : ''}`}>
                  <button
                    type="button"
                    className={`check-circle ${checked ? 'checked' : ''}`}
                    onClick={() =>
                      onUpdateReset(monthKey, {
                        checklist: { ...(resetRec.checklist || {}), [item.id]: !checked },
                      })
                    }
                  >
                    {checked && <Check size={14} strokeWidth={3} />}
                  </button>
                  <span className="task-text">{item.label}</span>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
