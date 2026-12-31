import { useState } from 'react';
import { Trash2, Plus, CheckCircle2, Clock, Sparkles } from 'lucide-react';
import { computeDayProgress, getDayRecord, shiftDateKey } from '../../store/useAgendaStore';
import { SPRITES } from '../../assets/sprites';

/* ===================== JOURNEY VIEW ===================== */
export function JourneyView({ state, todayKey, streak, level, t }) {
  const s = t.sections.journey;

  // Compute total completed tasks across all recorded days
  let totalDone = 0;
  let summitDays = 0;
  Object.values(state.days).forEach((d) => {
    const p = computeDayProgress(d);
    totalDone += p.done;
    if (p.total > 0 && p.pct === 100) summitDays += 1;
  });

  // Build last 14 days history
  const recent = Array.from({ length: 14 }, (_, idx) => {
    const key = shiftDateKey(todayKey, -(13 - idx));
    const rec = getDayRecord(state.days, key);
    const prog = computeDayProgress(rec);
    return { key, dayNum: key.slice(8), pct: prog.pct, done: prog.done };
  });

  const badges = [
    {
      id: 'b1',
      title: state.lang === 'es' ? 'Primer Paso' : 'First Step',
      desc: state.lang === 'es' ? 'Completa tu primera tarea' : 'Complete your first task',
      sprite: SPRITES.walk,
      unlocked: totalDone >= 1,
    },
    {
      id: 'b2',
      title: state.lang === 'es' ? 'Cima Alcanzada' : 'Summit Reached',
      desc: state.lang === 'es' ? 'Llega al 100% un día' : 'Hit 100% in a day',
      sprite: SPRITES.glasses,
      unlocked: summitDays >= 1,
    },
    {
      id: 'b3',
      title: state.lang === 'es' ? 'Racha en Llamas' : 'Streak on Fire',
      desc: state.lang === 'es' ? 'Mantén 3 días de racha' : 'Keep a 3-day streak',
      sprite: SPRITES.fire,
      unlocked: streak >= 3,
    },
    {
      id: 'b4',
      title: state.lang === 'es' ? 'Soñador Activo' : 'Goal Dreamer',
      desc: state.lang === 'es' ? 'Ten 3 o más metas' : 'Create 3+ goals',
      sprite: SPRITES.letters,
      unlocked: state.goals.length >= 3,
    },
    {
      id: 'b5',
      title: state.lang === 'es' ? 'Explorador Nivel 2' : 'Level 2 Explorer',
      desc: state.lang === 'es' ? 'Alcanza 100 puntos' : 'Reach 100 points',
      sprite: SPRITES.studio,
      unlocked: level >= 2,
    },
  ];

  return (
    <div className="section-page">
      <div className="page-header">
        <div>
          <h1>{s.title}</h1>
          <p>{s.sub}</p>
        </div>
        <img src={SPRITES.walk} alt="Snoopy recorrido" className="page-header-sprite" />
      </div>

      <div className="grid-3">
        <div className="glass-card stat-tile">
          <span>{s.totalDone}</span>
          <strong>{totalDone}</strong>
        </div>
        <div className="glass-card stat-tile">
          <span>{s.bestStreak}</span>
          <strong>{streak} 🔥</strong>
        </div>
        <div className="glass-card stat-tile">
          <span>{s.currentLevel}</span>
          <strong>
            {t.level} {level} ({state.points} pts)
          </strong>
        </div>
      </div>

      <section className="glass-card">
        <h2 className="card-title">{s.recentDays}</h2>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(14, minmax(0, 1fr))',
            gap: 8,
            alignItems: 'end',
            height: 140,
            paddingTop: 12,
          }}
        >
          {recent.map((item) => (
            <div
              key={item.key}
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, height: '100%', justifyContent: 'flex-end' }}
              title={`${item.key}: ${item.pct}%`}
            >
              <div
                style={{
                  width: '100%',
                  maxWidth: 26,
                  height: `${Math.max(10, item.pct)}%`,
                  borderRadius: '10px 10px 6px 6px',
                  background: item.pct > 0 ? 'var(--accent)' : 'var(--accent-soft)',
                  opacity: item.pct > 0 ? 0.92 : 0.65,
                  transition: 'height 0.4s ease',
                }}
              />
              <span style={{ fontSize: '0.7rem', color: 'var(--ink-muted)' }}>{item.dayNum}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="glass-card">
        <h2 className="card-title">{s.badges}</h2>
        <div className="badges-grid">
          {badges.map((b) => (
            <div key={b.id} className={`badge-tile ${b.unlocked ? '' : 'locked'}`}>
              <img src={b.sprite} alt={b.title} />
              <strong>{b.title}</strong>
              <span>{b.desc}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ===================== GOALS VIEW ===================== */
export function GoalsView({ state, t, onAddGoal, onUpdateGoalProgress, onDeleteGoal }) {
  const s = t.sections.goals;
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Personal');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddGoal(title, category);
    setTitle('');
  };

  return (
    <div className="section-page">
      <div className="page-header">
        <div>
          <h1>{s.title}</h1>
          <p>{s.sub}</p>
        </div>
        <img src={SPRITES.glasses} alt="Snoopy metas" className="page-header-sprite" />
      </div>

      <section className="glass-card">
        <form className="inline-form" onSubmit={handleSubmit} style={{ flexWrap: 'wrap' }}>
          <input
            type="text"
            className="pill-input"
            placeholder={s.addPlaceholder}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <select
            className="pill-select"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="Personal">Personal</option>
            <option value="Crecimiento">{state.lang === 'es' ? 'Crecimiento' : 'Growth'}</option>
            <option value="Salud">{state.lang === 'es' ? 'Salud' : 'Health'}</option>
            <option value="Finanzas">{state.lang === 'es' ? 'Finanzas' : 'Finance'}</option>
            <option value="Creatividad">{state.lang === 'es' ? 'Creatividad' : 'Creativity'}</option>
          </select>
          <button type="submit" className="btn-primary">
            <Plus size={16} /> {s.addBtn}
          </button>
        </form>
      </section>

      <div className="grid-2">
        {state.goals.map((g) => (
          <section key={g.id} className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
              <div>
                <span className="task-tag" style={{ display: 'inline-block', marginBottom: 6 }}>
                  {g.category}
                </span>
                <h3 style={{ margin: 0, fontSize: '1rem' }}>{g.title}</h3>
              </div>
              <button type="button" className="delete-btn" onClick={() => onDeleteGoal(g.id)} aria-label="Eliminar meta">
                <Trash2 size={15} />
              </button>
            </div>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${g.progress}%` }} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={g.progress}
                onChange={(e) => onUpdateGoalProgress(g.id, Number(e.target.value))}
                className="range-slider"
              />
              <strong style={{ minWidth: 42, textAlign: 'right', fontSize: '0.88rem', color: 'var(--accent-text)' }}>
                {g.progress}%
              </strong>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

/* ===================== CONTENT VIEW ===================== */
export function ContentView({ state, t, onAddContent, onCycleStatus, onDeleteContent }) {
  const s = t.sections.content;
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState('Libro');
  const [note, setNote] = useState('');

  const statusLabels = {
    todo: state.lang === 'es' ? 'Por ver / leer' : 'To explore',
    in_progress: state.lang === 'es' ? 'En progreso' : 'In progress',
    done: state.lang === 'es' ? 'Completado' : 'Finished',
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddContent(title, kind, note);
    setTitle('');
    setNote('');
  };

  return (
    <div className="section-page">
      <div className="page-header">
        <div>
          <h1>{s.title}</h1>
          <p>{s.sub}</p>
        </div>
        <img src={SPRITES.studio} alt="Snoopy contenido y música" className="page-header-sprite" />
      </div>

      <section className="glass-card">
        <form className="inline-form" onSubmit={handleSubmit} style={{ flexWrap: 'wrap' }}>
          <input
            type="text"
            className="pill-input"
            placeholder={s.addPlaceholder}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <select className="pill-select" value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="Libro">{state.lang === 'es' ? 'Libro' : 'Book'}</option>
            <option value="Película">{state.lang === 'es' ? 'Película' : 'Movie'}</option>
            <option value="Serie">Serie</option>
            <option value="Video">Video</option>
            <option value="Idea">Idea</option>
          </select>
          <input
            type="text"
            className="pill-input"
            placeholder={state.lang === 'es' ? 'Nota breve...' : 'Quick note...'}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <button type="submit" className="btn-primary">
            <Plus size={16} /> {s.addBtn}
          </button>
        </form>
      </section>

      <div className="task-list">
        {state.content.map((item) => (
          <div key={item.id} className="glass-card" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <span className="task-tag">{item.kind}</span>
            <div style={{ flex: 1, minWidth: 160 }}>
              <strong style={{ display: 'block', fontSize: '0.96rem' }}>{item.title}</strong>
              {item.note && <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>{item.note}</span>}
            </div>
            <button
              type="button"
              className="btn-soft"
              onClick={() => onCycleStatus(item.id)}
              title="Cambiar estado"
            >
              {item.status === 'done' ? (
                <CheckCircle2 size={14} />
              ) : item.status === 'in_progress' ? (
                <Sparkles size={14} />
              ) : (
                <Clock size={14} />
              )}
              {statusLabels[item.status]}
            </button>
            <button type="button" className="delete-btn" onClick={() => onDeleteContent(item.id)} aria-label="Eliminar">
              <Trash2 size={15} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
