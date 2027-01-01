import { useState } from 'react';
import { motion } from 'motion/react';
import { Plus, Trash2 } from 'lucide-react';
import { SPRITES } from '../../assets/sprites';
import MoneyView from './MoneyView';
import { SPRING_BOUNCY, SPRING_SNAPPY } from '../ui/motionTokens';
import { SpringButton, SpringCheckbox } from '../ui/AnimateUI';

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
                <motion.button
                  key={idx}
                  type="button"
                  className={`water-cup ${filled ? 'filled' : ''}`}
                  whileHover={{ scale: 1.1, y: -2 }}
                  whileTap={{ scale: 0.86 }}
                  animate={{ scale: filled ? 1.04 : 1 }}
                  transition={SPRING_BOUNCY}
                  onClick={() =>
                    onUpdateDay(dateKey, {
                      water: dayRecord.water === idx + 1 ? idx : idx + 1,
                    })
                  }
                  aria-label={`Vaso ${idx + 1}`}
                >
                  💧
                </motion.button>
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
            <motion.button
              key={m.id}
              type="button"
              className={`mood-chip mood-chip-with-sprite ${dayRecord.mood === m.id ? 'active' : ''}`}
              whileHover={{ scale: 1.04, y: -2 }}
              whileTap={{ scale: 0.94 }}
              transition={SPRING_SNAPPY}
              onClick={() => onUpdateDay(dateKey, { mood: m.id })}
            >
              <img src={m.sprite} alt="" className="mood-chip-sprite" />
              <span>{m.label}</span>
            </motion.button>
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
                <SpringCheckbox
                  checked={done}
                  onToggle={() => onToggleHabit(dateKey, h.id)}
                  ariaLabel={h.label}
                />
                <span>{h.emoji}</span>
                <span className="task-text">{h.label}</span>
                <motion.button
                  type="button"
                  className="delete-btn"
                  whileHover={{ scale: 1.12 }}
                  whileTap={{ scale: 0.88 }}
                  transition={SPRING_SNAPPY}
                  onClick={() => onDeleteHabit(h.id)}
                  aria-label="Eliminar hábito"
                >
                  <Trash2 size={15} />
                </motion.button>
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
          <SpringButton type="submit" className="btn-primary">
            <Plus size={16} /> {t.add}
          </SpringButton>
        </form>
      </section>
    </div>
  );
}
