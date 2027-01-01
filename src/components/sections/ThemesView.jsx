import { motion } from 'motion/react';
import { Sunrise, Sun, Moon, Sparkles, Palette, Check, Clock } from 'lucide-react';
import { COMPANIONS, DEFAULT_THEME_SCHEDULE } from '../../data/themes';
import { SPRING_SNAPPY } from '../ui/motionTokens';

const PERIOD_META = {
  morning: {
    icon: Sunrise,
    hours: '05:00 – 11:59',
    label: { es: 'Mañana', en: 'Morning' },
    vibe: { es: 'Colores pasteles suaves', en: 'Soft pastel colors' },
    badgeBg: 'rgba(255, 241, 184, 0.35)',
  },
  afternoon: {
    icon: Sun,
    hours: '12:00 – 18:59',
    label: { es: 'Tarde', en: 'Afternoon' },
    vibe: { es: 'Colores pasteles cálidos', en: 'Warm pastel colors' },
    badgeBg: 'rgba(250, 200, 172, 0.35)',
  },
  night: {
    icon: Moon,
    hours: '19:00 – 04:59',
    label: { es: 'Noche', en: 'Night' },
    vibe: { es: 'Pasteles nocturnos oscuros', en: 'Dark pastel night tones' },
    badgeBg: 'rgba(130, 148, 224, 0.28)',
  },
};

const ALL_THEMES = Object.values(COMPANIONS);

export default function ThemesView({
  state,
  activeTheme,
  t,
  onUpdateSettings,
}) {
  const isEs = state.lang === 'es';
  const s = t.sections.themes;
  const themeMode = state.themeMode === 'manual' ? 'manual' : 'auto';
  const schedule = {
    ...DEFAULT_THEME_SCHEDULE,
    ...(state.themeSchedule || {}),
  };

  const handleSetMode = (nextMode) => {
    if (nextMode === 'manual') {
      onUpdateSettings({
        themeMode: 'manual',
        companion: activeTheme.companionId,
      });
    } else {
      onUpdateSettings({
        themeMode: 'auto',
      });
    }
  };

  const handleAssignSlot = (period, themeId) => {
    onUpdateSettings({
      themeMode: 'auto',
      themeSchedule: {
        ...schedule,
        [period]: themeId,
      },
    });
  };

  const handleSelectManualTheme = (themeId) => {
    onUpdateSettings({
      themeMode: 'manual',
      companion: themeId,
    });
  };

  const currentPeriodLabel = PERIOD_META[activeTheme.period]?.label[state.lang] || '';

  return (
    <div className="section-page">
      <div className="page-header">
        <div>
          <h1>{s.title}</h1>
          <p>{s.sub}</p>
        </div>
        <img
          src={activeTheme.companion.sprite}
          alt={activeTheme.companion.name[state.lang]}
          className="page-header-sprite"
        />
      </div>

      {/* Mode Switcher: Automatic by time of day vs Fixed Theme */}
      <section className="glass-card">
        <div className="themes-mode-head">
          <div>
            <h2 className="card-title" style={{ marginBottom: 4 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Clock size={18} />
                {s.modeTitle}
              </span>
            </h2>
            <p className="themes-helper-text">{s.modeSub}</p>
          </div>
          <span className="themes-live-pill">
            <Sparkles size={13} />
            {isEs
              ? `Ahora (${currentPeriodLabel}): ${activeTheme.companion.name.es}`
              : `Now (${currentPeriodLabel}): ${activeTheme.companion.name.en}`}
          </span>
        </div>

        <div className="themes-mode-toggle" role="tablist" aria-label={s.modeTitle}>
          <motion.button
            type="button"
            id="btn-theme-mode-auto"
            role="tab"
            aria-selected={themeMode === 'auto'}
            className={`themes-mode-btn ${themeMode === 'auto' ? 'active' : ''}`}
            whileHover={{ y: -2, scale: 1.01 }}
            whileTap={{ scale: 0.97 }}
            transition={SPRING_SNAPPY}
            onClick={() => handleSetMode('auto')}
          >
            <Sparkles size={16} />
            <div>
              <strong>{s.autoMode}</strong>
              <span>{s.autoModeDesc}</span>
            </div>
          </motion.button>

          <motion.button
            type="button"
            id="btn-theme-mode-manual"
            role="tab"
            aria-selected={themeMode === 'manual'}
            className={`themes-mode-btn ${themeMode === 'manual' ? 'active' : ''}`}
            whileHover={{ y: -2, scale: 1.01 }}
            whileTap={{ scale: 0.97 }}
            transition={SPRING_SNAPPY}
            onClick={() => handleSetMode('manual')}
          >
            <Palette size={16} />
            <div>
              <strong>{s.manualMode}</strong>
              <span>{s.manualModeDesc}</span>
            </div>
          </motion.button>
        </div>
      </section>

      {/* Hourly Schedule Selector (Morning / Afternoon / Night) */}
      <section className="glass-card">
        <div className="themes-section-head">
          <div>
            <h2 className="card-title" style={{ marginBottom: 4 }}>
              {s.scheduleTitle}
            </h2>
            <p className="themes-helper-text">{s.scheduleSub}</p>
          </div>
        </div>

        <div className="themes-schedule-grid">
          {(['morning', 'afternoon', 'night']).map((period) => {
            const meta = PERIOD_META[period];
            const Icon = meta.icon;
            const selectedId = schedule[period];
            const recommended = ALL_THEMES.filter((th) => th.period === period);
            const isCurrentNow = themeMode === 'auto' && activeTheme.period === period;

            return (
              <div
                key={period}
                className={`theme-period-box ${isCurrentNow ? 'is-current' : ''}`}
              >
                <div className="theme-period-header">
                  <div className="theme-period-title-wrap">
                    <span className="theme-period-icon" style={{ background: meta.badgeBg }}>
                      <Icon size={17} />
                    </span>
                    <div>
                      <strong className="theme-period-name">{meta.label[state.lang]}</strong>
                      <span className="theme-period-hours">
                        {meta.hours} · {meta.vibe[state.lang]}
                      </span>
                    </div>
                  </div>
                  {isCurrentNow && (
                    <span className="theme-now-badge">
                      {isEs ? 'Activo ahora' : 'Active now'}
                    </span>
                  )}
                </div>

                <div className="theme-slot-options">
                  {recommended.map((th) => {
                    const isPicked = selectedId === th.id;
                    const previewSky = th.skies[th.defaultSky] || th.skies.day;
                    const isDarkCard = Boolean(previewSky.isDark);
                    return (
                      <button
                        key={th.id}
                        type="button"
                        id={`slot-${period}-${th.id}`}
                        className={`theme-choice-card ${isPicked ? 'selected' : ''} ${isDarkCard ? 'is-dark-preview' : ''}`}
                        style={{
                          background: `linear-gradient(145deg, ${previewSky.bgTop}, ${previewSky.bgMid} 60%, ${previewSky.bgBot})`,
                          borderColor: isPicked ? th.palette.accent : undefined,
                        }}
                        onClick={() => handleAssignSlot(period, th.id)}
                      >
                        <div className="theme-choice-top">
                          <img
                            src={th.sprite}
                            alt={th.name[state.lang]}
                            className="theme-choice-sprite"
                          />
                          {isPicked && (
                            <span
                              className="theme-picked-check"
                              style={{ background: th.palette.accent }}
                            >
                              <Check size={12} strokeWidth={3} />
                            </span>
                          )}
                        </div>
                        <strong className="theme-choice-name">{th.name[state.lang]}</strong>
                        <span className="theme-choice-tag">{th.tagline[state.lang]}</span>
                        <div className="theme-swatches-row">
                          {th.swatches.map((hex, i) => (
                            <span
                              key={i}
                              className="theme-swatch-dot"
                              style={{ background: hex }}
                            />
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Allow choosing any other theme from the full pastel collection for this slot */}
                <label className="theme-any-select-row">
                  <span>{isEs ? 'O elige cualquier tema:' : 'Or pick any theme:'}</span>
                  <select
                    className="pill-select theme-any-select"
                    value={selectedId}
                    onChange={(e) => handleAssignSlot(period, e.target.value)}
                    aria-label={`${meta.label[state.lang]} theme`}
                  >
                    {ALL_THEMES.map((th) => (
                      <option key={th.id} value={th.id}>
                        {th.name[state.lang]} ({PERIOD_META[th.period].label[state.lang]})
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            );
          })}
        </div>
      </section>

      {/* Complete Pastel Themes Gallery (with each theme's unique Snoopy trio) */}
      <section className="glass-card">
        <div className="themes-section-head">
          <div>
            <h2 className="card-title" style={{ marginBottom: 4 }}>
              {s.galleryTitle}
            </h2>
            <p className="themes-helper-text">{s.gallerySub}</p>
          </div>
        </div>

        <div className="themes-gallery-grid">
          {ALL_THEMES.map((th) => {
            const previewSky = th.skies[th.defaultSky] || th.skies.day;
            const isDarkCard = Boolean(previewSky.isDark);
            const isActiveNow = activeTheme.companionId === th.id;
            const isFixedSelected = themeMode === 'manual' && state.companion === th.id;

            return (
              <article
                key={th.id}
                className={`theme-gallery-card ${isActiveNow ? 'is-active' : ''} ${isDarkCard ? 'is-dark-preview' : ''}`}
                style={{
                  background: `linear-gradient(155deg, ${previewSky.bgTop}, ${previewSky.bgMid} 58%, ${previewSky.bgBot})`,
                  borderColor: isActiveNow ? th.palette.accent : undefined,
                }}
              >
                <div className="theme-gallery-top">
                  <span className="theme-gallery-period-chip">
                    {PERIOD_META[th.period].label[state.lang]}
                  </span>
                  <div className="theme-swatches-row">
                    {th.swatches.map((hex, i) => (
                      <span key={i} className="theme-swatch-dot" style={{ background: hex }} />
                    ))}
                  </div>
                </div>

                <div className="theme-gallery-sprites">
                  <img src={th.companionLeft} alt="" className="theme-trio-side" />
                  <img src={th.sprite} alt={th.name[state.lang]} className="theme-trio-main" />
                  <img src={th.companionRight} alt="" className="theme-trio-side" />
                </div>

                <div className="theme-gallery-info">
                  <strong>{th.name[state.lang]}</strong>
                  <span>{th.tagline[state.lang]}</span>
                </div>

                <div className="theme-gallery-actions">
                  <button
                    type="button"
                    className={`theme-apply-btn ${isFixedSelected ? 'active' : ''}`}
                    style={
                      isFixedSelected
                        ? { background: th.palette.accent, color: '#fff', borderColor: th.palette.accent }
                        : undefined
                    }
                    onClick={() => handleSelectManualTheme(th.id)}
                  >
                    {isFixedSelected
                      ? isEs
                        ? 'Tema fijo activo'
                        : 'Active fixed theme'
                      : isEs
                        ? 'Usar tema fijo'
                        : 'Use fixed theme'}
                  </button>

                  <div className="theme-quick-slots" role="group" aria-label={isEs ? 'Asignar horario' : 'Assign time slot'}>
                    {(['morning', 'afternoon', 'night']).map((p) => {
                      const PIcon = PERIOD_META[p].icon;
                      const assigned = schedule[p] === th.id;
                      return (
                        <button
                          key={p}
                          type="button"
                          className={`theme-mini-slot-btn ${assigned ? 'assigned' : ''}`}
                          style={assigned ? { background: th.palette.accent, color: '#fff' } : undefined}
                          onClick={() => handleAssignSlot(p, th.id)}
                          title={`${isEs ? 'Usar en' : 'Use for'} ${PERIOD_META[p].label[state.lang]}`}
                        >
                          <PIcon size={13} />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
