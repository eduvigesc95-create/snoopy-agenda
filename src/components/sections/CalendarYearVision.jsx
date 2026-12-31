import { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2, ArrowRight } from 'lucide-react';
import {
  formatDateKey,
  parseDateKey,
  getDayRecord,
  computeDayProgress,
} from '../../store/useAgendaStore';
import { SPRITES, resolveSprite } from '../../assets/sprites';

/* ===================== CALENDAR VIEW ===================== */
export function CalendarView({ state, dateKey, todayKey, t, onOpenDayInToday }) {
  const s = t.sections.calendar;
  const initialDt = parseDateKey(dateKey);
  const [viewYear, setViewYear] = useState(initialDt.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDt.getMonth());
  const [selectedKey, setSelectedKey] = useState(dateKey);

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

  const selRec = getDayRecord(state.days, selectedKey);
  const selProg = computeDayProgress(selRec);

  return (
    <div className="section-page">
      <div className="page-header">
        <div>
          <h1>{s.title}</h1>
          <p>{s.sub}</p>
        </div>
        <img src={SPRITES.reading} alt="Snoopy calendario" className="page-header-sprite" />
      </div>

      <div className="grid-2" style={{ gridTemplateColumns: 'minmax(0, 1.6fr) minmax(0, 1fr)' }}>
        <section className="glass-card">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <button type="button" className="hero-date-btn" onClick={prevMonth} aria-label="Mes anterior">
              <ChevronLeft size={18} />
            </button>
            <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem' }}>
              {t.months[viewMonth]} {viewYear}
            </strong>
            <button type="button" className="hero-date-btn" onClick={nextMonth} aria-label="Mes siguiente">
              <ChevronRight size={18} />
            </button>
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
              const count = (rec?.todos?.length || 0) + (rec?.priority?.text ? 1 : 0);
              return (
                <button
                  key={cellKey}
                  type="button"
                  className={`cal-cell ${cellKey === todayKey ? 'is-today' : ''} ${cellKey === selectedKey ? 'is-selected' : ''}`}
                  onClick={() => setSelectedKey(cellKey)}
                >
                  <strong style={{ fontSize: '0.86rem' }}>{Number(cellKey.slice(8))}</strong>
                  <div className="cal-dots">
                    {Array.from({ length: Math.min(4, count) }).map((_, i) => (
                      <span key={i} className="cal-dot" />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="glass-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.08rem' }}>{selectedKey}</strong>
            <span className="task-tag">{selProg.pct}%</span>
          </div>

          {selRec.priority?.text && (
            <div className="priority-active-box">
              <span className="task-text">⭐ {selRec.priority.text}</span>
            </div>
          )}

          {selRec.todos.length === 0 && !selRec.priority?.text ? (
            <p style={{ color: 'var(--ink-muted)', fontSize: '0.88rem', margin: 0 }}>
              {t.nothingPlanned}.
            </p>
          ) : (
            <div className="task-list">
              {selRec.todos.map((item) => (
                <div key={item.id} className={`task-row ${item.done ? 'done' : ''}`}>
                  <span className="task-text">{item.text}</span>
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            className="btn-primary"
            style={{ marginTop: 'auto' }}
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
const CARD_TINTS = ['#FCE4EE', '#FFF3D6', '#E9E5FF', '#E0F2FE', '#E6F7EE'];
const STICKER_CHOICES = ['heart', 'classic', 'painter', 'moon', 'cape', 'balloon', 'headphones'];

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
