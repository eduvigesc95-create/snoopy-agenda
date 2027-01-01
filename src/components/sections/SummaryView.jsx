import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Wallet,
  HeartPulse,
  CalendarDays,
  ArrowUpRight,
  Droplets,
  Moon,
  CheckCircle2,
  Clock,
  Bell,
  Sparkles,
  Calendar as CalendarIcon,
  Layers,
  BarChart3,
} from 'lucide-react';
import { CURRENCIES, parseDateKey } from '../../store/useAgendaStore';
import {
  CURRENCY_META,
  formatCurrency,
  getCategoryEmoji,
  normalizeCurrency,
} from '../../utils/moneyExport';
import {
  computeAgendaSummary,
  shiftSummaryAnchor,
  formatSummaryRangeLabel,
} from '../../utils/summaryEngine';
import { SPRITES } from '../../assets/sprites';
import { SpringButton, SpringTabs } from '../ui/AnimateUI';
import { SPRING_GENTLE, SPRING_SNAPPY } from '../ui/motionTokens';

const MOOD_META = {
  happy: { es: 'Feliz', en: 'Happy', sprite: SPRITES.glasses },
  loved: { es: 'Agradecido', en: 'Loved', sprite: SPRITES.letters },
  calm: { es: 'Tranquilo', en: 'Calm', sprite: SPRITES.spa },
  tired: { es: 'Cansado', en: 'Tired', sprite: SPRITES.sleepy },
  stressed: { es: 'Abrumado', en: 'Stressed', sprite: SPRITES.fire },
};

/* Compact animated circular progress ring for Calendar completion */
function MiniProgressRing({ pct, size = 76, color = 'var(--accent)' }) {
  const clamped = Math.max(0, Math.min(100, pct || 0));
  const stroke = 7;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - clamped / 100);

  return (
    <div className="summary-ring-wrap" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(120, 108, 136, 0.16)"
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: offset }}
          transition={SPRING_GENTLE}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="summary-ring-val">{clamped}%</span>
    </div>
  );
}

export default function SummaryView({
  state,
  todayKey,
  t,
  onNavigateTab,
  onOpenDayInToday,
}) {
  const isEs = state.lang === 'es';
  const s = t.sections.summary;

  const [timeframe, setTimeframe] = useState('week'); // 'day' | 'week' | 'month'
  const [anchorDateKey, setAnchorDateKey] = useState(todayKey);

  const summary = useMemo(
    () =>
      computeAgendaSummary({
        state,
        timeframe,
        anchorDateKey,
        todayKey,
      }),
    [state, timeframe, anchorDateKey, todayKey]
  );

  const rangeLabel = useMemo(
    () => formatSummaryRangeLabel(timeframe, summary.range, t, state.lang),
    [timeframe, summary.range, t, state.lang]
  );

  const isCurrentPeriod =
    todayKey >= summary.range.startDate && todayKey <= summary.range.endDate;

  const handleShift = (delta) => {
    setAnchorDateKey((prev) => shiftSummaryAnchor(timeframe, prev, delta));
  };

  const handleResetToCurrent = () => {
    setAnchorDateKey(todayKey);
  };

  const timeframeLabel =
    timeframe === 'day'
      ? isEs
        ? 'Diario'
        : 'Daily'
      : timeframe === 'week'
        ? isEs
          ? 'Semanal'
          : 'Weekly'
        : isEs
          ? 'Mensual'
          : 'Monthly';

  const dominantMoodMeta = summary.health.dominantMood
    ? MOOD_META[summary.health.dominantMood]
    : null;

  return (
    <div className="section-page summary-page">
      {/* Header matching standard section pages */}
      <div className="page-header">
        <div>
          <h1>{s.title}</h1>
          <p>{s.sub}</p>
        </div>
        <img src={SPRITES.studio} alt="Snoopy resumen" className="page-header-sprite" />
      </div>

      {/* Period Switcher (Diario · Semanal · Mensual) + Date Stepper */}
      <section className="glass-card summary-toolbar-card">
        <div className="summary-toolbar-row">
          <SpringTabs
            layoutId="summary-timeframe-pill"
            value={timeframe}
            onChange={(nextTf) => {
              setTimeframe(nextTf);
              setAnchorDateKey(todayKey);
            }}
            ariaLabel={isEs ? 'Periodo de resumen' : 'Summary timeframe'}
            tabs={[
              { id: 'day', label: isEs ? 'Diario' : 'Daily', icon: CalendarIcon },
              { id: 'week', label: isEs ? 'Semanal' : 'Weekly', icon: Layers },
              { id: 'month', label: isEs ? 'Mensual' : 'Monthly', icon: BarChart3 },
            ]}
          />

          <div className="summary-date-stepper">
            <SpringButton
              className="icon-mini-btn"
              onClick={() => handleShift(-1)}
              aria-label={isEs ? 'Periodo anterior' : 'Previous period'}
            >
              <ChevronLeft size={17} />
            </SpringButton>
            <span className="summary-range-pill">{rangeLabel}</span>
            <SpringButton
              className="icon-mini-btn"
              onClick={() => handleShift(1)}
              aria-label={isEs ? 'Periodo siguiente' : 'Next period'}
            >
              <ChevronRight size={17} />
            </SpringButton>
            {!isCurrentPeriod && (
              <SpringButton className="btn-soft summary-today-jump" onClick={handleResetToCurrent}>
                {isEs ? 'Actual' : 'Current'}
              </SpringButton>
            )}
          </div>
        </div>
      </section>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={`${timeframe}-${summary.range.startDate}`}
          className="summary-content-stack"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2 }}
        >
          {/* ===================== TOP 3-COLUMN KPI STRIP (DINERO · SALUD · CALENDARIO) ===================== */}
          <div className="grid-3 summary-kpi-strip">
            {/* KPI 1: Dinero */}
            <section className="glass-card summary-kpi-card">
              <div className="summary-kpi-head">
                <span className="summary-kpi-eyebrow is-money">
                  <Wallet size={14} />
                  {isEs ? `Dinero · ${timeframeLabel}` : `Money · ${timeframeLabel}`}
                </span>
                <SpringButton
                  className="summary-link-btn"
                  onClick={() => onNavigateTab('money')}
                  aria-label={isEs ? 'Ir a Dinero' : 'Go to Money'}
                >
                  <ArrowUpRight size={15} />
                </SpringButton>
              </div>
              <div className="summary-kpi-money-list">
                {CURRENCIES.map((cur) => {
                  const meta = CURRENCY_META[cur];
                  const m = summary.money.byCurrency[cur];
                  return (
                    <div key={cur} className="summary-kpi-money-row">
                      <span className="money-cur-pill compact" style={{ background: meta.softBg, color: meta.tint }}>
                        {meta.flag} {meta.short}
                      </span>
                      <strong className={m.spent > 0 ? 'summary-val-spent' : ''}>
                        {formatCurrency(m.spent, cur)}
                      </strong>
                    </div>
                  );
                })}
              </div>
              <span className="summary-kpi-foot">
                {summary.money.totalTransactions}{' '}
                {isEs
                  ? summary.money.totalTransactions === 1
                    ? 'movimiento registrado'
                    : 'movimientos registrados'
                  : summary.money.totalTransactions === 1
                    ? 'entry logged'
                    : 'entries logged'}
              </span>
            </section>

            {/* KPI 2: Salud */}
            <section className="glass-card summary-kpi-card">
              <div className="summary-kpi-head">
                <span className="summary-kpi-eyebrow is-health">
                  <HeartPulse size={14} />
                  {isEs ? `Salud · ${timeframeLabel}` : `Health · ${timeframeLabel}`}
                </span>
                <SpringButton
                  className="summary-link-btn"
                  onClick={() => onNavigateTab('health')}
                  aria-label={isEs ? 'Ir a Salud' : 'Go to Health'}
                >
                  <ArrowUpRight size={15} />
                </SpringButton>
              </div>
              <div className="summary-kpi-health-metrics">
                <div>
                  <span className="summary-mini-label">💧 {isEs ? 'Agua' : 'Water'}</span>
                  <strong>
                    {summary.health.waterAvg}
                    <small> / 8</small>
                  </strong>
                </div>
                <div>
                  <span className="summary-mini-label">🌙 {isEs ? 'Sueño' : 'Sleep'}</span>
                  <strong>
                    {summary.health.sleepAvg !== null ? `${summary.health.sleepAvg}h` : '—'}
                  </strong>
                </div>
                <div>
                  <span className="summary-mini-label">✨ {isEs ? 'Hábitos' : 'Habits'}</span>
                  <strong>{summary.health.habitsPct}%</strong>
                </div>
              </div>
              <span className="summary-kpi-foot">
                {dominantMoodMeta
                  ? isEs
                    ? `Ánimo predominante: ${dominantMoodMeta.es}`
                    : `Top mood: ${dominantMoodMeta.en}`
                  : isEs
                    ? 'Sin registro de ánimo en este periodo'
                    : 'No mood logged in this period'}
              </span>
            </section>

            {/* KPI 3: Calendario */}
            <section className="glass-card summary-kpi-card">
              <div className="summary-kpi-head">
                <span className="summary-kpi-eyebrow is-calendar">
                  <CalendarDays size={14} />
                  {isEs ? `Calendario · ${timeframeLabel}` : `Calendar · ${timeframeLabel}`}
                </span>
                <SpringButton
                  className="summary-link-btn"
                  onClick={() => onNavigateTab('calendar')}
                  aria-label={isEs ? 'Ir a Calendario' : 'Go to Calendar'}
                >
                  <ArrowUpRight size={15} />
                </SpringButton>
              </div>
              <div className="summary-kpi-cal-body">
                <MiniProgressRing pct={summary.calendar.completionPct} size={70} />
                <div className="summary-kpi-cal-nums">
                  <strong>
                    {summary.calendar.totalCompleted} / {summary.calendar.totalScheduled}
                  </strong>
                  <span>
                    {isEs ? 'completadas' : 'completed'} · {summary.calendar.totalPending}{' '}
                    {isEs ? 'pendientes' : 'pending'}
                  </span>
                </div>
              </div>
              <span className="summary-kpi-foot">
                {timeframe === 'day'
                  ? summary.calendar.totalReminders > 0
                    ? isEs
                      ? `${summary.calendar.totalReminders} con recordatorio`
                      : `${summary.calendar.totalReminders} with reminders`
                    : isEs
                      ? 'Sin alarmas programadas hoy'
                      : 'No alarms scheduled today'
                  : isEs
                    ? `${summary.calendar.perfectDays} días al 100% en este rango`
                    : `${summary.calendar.perfectDays} days at 100% in range`}
              </span>
            </section>
          </div>

          {/* ===================== BLOQUE 1: RESUMEN DE DINERO (3 DIVISAS SEPARADAS) ===================== */}
          <section className="glass-card summary-section-card">
            <div className="summary-section-head">
              <div className="summary-section-title-group">
                <img src={SPRITES.soda} alt="" className="card-mini-sprite" />
                <div>
                  <h2>{isEs ? `Resumen de Dinero (${timeframeLabel})` : `Money Summary (${timeframeLabel})`}</h2>
                  <p className="themes-helper-text">
                    {isEs
                      ? 'Totales separados por divisa (COP, Binance USD y Bolívares) sin mezclar monedas.'
                      : 'Separate currency totals (COP, Binance USD, Bolívares) without mixing currencies.'}
                  </p>
                </div>
              </div>
              <SpringButton className="btn-soft" onClick={() => onNavigateTab('money')}>
                {isEs ? 'Abrir Dinero' : 'Open Money'}
                <ArrowUpRight size={14} />
              </SpringButton>
            </div>

            <div className="summary-money-grid">
              {CURRENCIES.map((cur) => {
                const meta = CURRENCY_META[cur];
                const m = summary.money.byCurrency[cur];
                const topCats = summary.money.topCategoriesByCurrency[cur] || [];
                return (
                  <div key={cur} className="summary-money-card">
                    <div className="summary-money-card-head">
                      <span className="money-cur-pill" style={{ background: meta.softBg, color: meta.tint }}>
                        {meta.flag} {meta.accountName[state.lang]}
                      </span>
                      <span className="summary-tx-count">
                        {m.txCount} {isEs ? 'mov.' : 'tx'}
                      </span>
                    </div>

                    <div className="summary-money-rows">
                      <div className="summary-money-metric">
                        <span>{isEs ? 'Gastado' : 'Spent'}</span>
                        <strong className="pdf-col-spent">{formatCurrency(m.spent, cur)}</strong>
                      </div>
                      <div className="summary-money-metric">
                        <span>{isEs ? 'Ingresos' : 'Income'}</span>
                        <strong className="pdf-col-savings">{formatCurrency(m.income, cur)}</strong>
                      </div>
                      <div className="summary-money-metric">
                        <span>{isEs ? 'Ahorro protegido' : 'Protected savings'}</span>
                        <strong className="pdf-col-available">{formatCurrency(m.periodProtectedSavings, cur)}</strong>
                      </div>
                      <div className="summary-money-metric">
                        <span>{isEs ? 'Disponible para gastar' : 'Spend left'}</span>
                        <strong className={m.periodSpendRemaining < 0 ? 'pdf-col-danger' : ''}>
                          {formatCurrency(m.periodSpendRemaining, cur)}
                        </strong>
                      </div>
                    </div>

                    {topCats.length > 0 && (
                      <div className="summary-top-cats">
                        <span className="summary-mini-label">
                          {isEs ? 'Mayores gastos' : 'Top categories'}
                        </span>
                        <div className="summary-cat-pills">
                          {topCats.map((c) => (
                            <span key={c.category} className="summary-cat-pill">
                              {getCategoryEmoji(c.category)} {c.category}:{' '}
                              <strong>{formatCurrency(c.amount, cur)}</strong>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Daily movements preview or Period spending days */}
            {timeframe === 'day' ? (
              summary.money.rangeTransactions.length > 0 ? (
                <div className="summary-subblock">
                  <span className="summary-mini-label">
                    {isEs ? 'Movimientos de este día' : 'Movements on this day'}
                  </span>
                  <div className="summary-list-compact">
                    {summary.money.rangeTransactions.slice(0, 6).map((tr) => {
                      const cur = normalizeCurrency(tr.currency);
                      const meta = CURRENCY_META[cur];
                      const isNeg = tr.type === 'expense' || tr.type === 'savings_withdraw';
                      return (
                        <div key={tr.id} className="summary-list-row">
                          <span className="money-cur-pill compact" style={{ background: meta.softBg, color: meta.tint }}>
                            {meta.flag} {meta.short}
                          </span>
                          <span className="summary-list-text">
                            <strong>{tr.desc}</strong>
                            {tr.category && <small> · {tr.category}</small>}
                          </span>
                          <strong className={isNeg ? 'pdf-col-danger' : 'pdf-col-savings'}>
                            {isNeg ? '-' : '+'}
                            {formatCurrency(tr.amount, cur)}
                          </strong>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <p className="summary-empty-inline">
                  {isEs
                    ? 'No registraste movimientos de dinero en este día.'
                    : 'No money movements recorded on this day.'}
                </p>
              )
            ) : (
              summary.money.activeMoneyDays.length > 0 && (
                <div className="summary-subblock">
                  <span className="summary-mini-label">
                    {isEs
                      ? `Días con gastos en este rango (${summary.money.activeMoneyDays.length})`
                      : `Days with spending in range (${summary.money.activeMoneyDays.length})`}
                  </span>
                  <div className="summary-money-days-strip">
                    {summary.money.activeMoneyDays.slice(-7).map((d) => (
                      <div key={d.date} className="summary-money-day-chip">
                        <strong>{d.date.slice(5)}</strong>
                        {d.COP > 0 && <span>🇨🇴 {formatCurrency(d.COP, 'COP')}</span>}
                        {d.USD > 0 && <span>🇺🇸 {formatCurrency(d.USD, 'USD')}</span>}
                        {d.VES > 0 && <span>🇻🇪 {formatCurrency(d.VES, 'VES')}</span>}
                      </div>
                    ))}
                  </div>
                </div>
              )
            )}
          </section>

          {/* ===================== BLOQUE 2: RESUMEN DE SALUD Y HÁBITOS ===================== */}
          <section className="glass-card summary-section-card">
            <div className="summary-section-head">
              <div className="summary-section-title-group">
                <img src={SPRITES.water} alt="" className="card-mini-sprite" />
                <div>
                  <h2>{isEs ? `Resumen de Salud (${timeframeLabel})` : `Health Summary (${timeframeLabel})`}</h2>
                  <p className="themes-helper-text">
                    {isEs
                      ? 'Hidratación, horas de sueño, estado de ánimo y constancia de tus hábitos.'
                      : 'Hydration, sleep hours, mood distribution, and habit consistency.'}
                  </p>
                </div>
              </div>
              <SpringButton className="btn-soft" onClick={() => onNavigateTab('health')}>
                {isEs ? 'Abrir Salud' : 'Open Health'}
                <ArrowUpRight size={14} />
              </SpringButton>
            </div>

            <div className="grid-2 summary-health-grid">
              {/* Hydration + Sleep + Mood summary */}
              <div className="summary-subcard">
                <div className="summary-health-stat-pair">
                  <div className="summary-mini-stat">
                    <span className="summary-mini-label">
                      <Droplets size={13} /> {isEs ? 'Hidratación' : 'Hydration'}
                    </span>
                    <strong>
                      {timeframe === 'day'
                        ? `${summary.health.waterTotal} / 8`
                        : `${summary.health.waterAvg} ${isEs ? 'vasos/día' : 'cups/day'}`}
                    </strong>
                    <small>
                      {timeframe === 'day'
                        ? `${Math.min(100, Math.round((summary.health.waterTotal / 8) * 100))}% ${isEs ? 'de la meta' : 'of goal'}`
                        : isEs
                          ? `${summary.health.waterTotal} vasos · ${summary.health.waterGoalDays} días meta cumplida`
                          : `${summary.health.waterTotal} cups · ${summary.health.waterGoalDays} goal days`}
                    </small>
                  </div>

                  <div className="summary-mini-stat">
                    <span className="summary-mini-label">
                      <Moon size={13} /> {isEs ? 'Descanso' : 'Sleep'}
                    </span>
                    <strong>
                      {summary.health.sleepAvg !== null ? `${summary.health.sleepAvg} h` : '—'}
                    </strong>
                    <small>
                      {summary.health.sleepLoggedDays > 0
                        ? timeframe === 'day'
                          ? isEs
                            ? 'Registrado hoy'
                            : 'Logged today'
                          : isEs
                            ? `Rango: ${summary.health.sleepMin}h – ${summary.health.sleepMax}h (${summary.health.sleepLoggedDays} días)`
                            : `Range: ${summary.health.sleepMin}h – ${summary.health.sleepMax}h (${summary.health.sleepLoggedDays}d)`
                        : isEs
                          ? 'Sin datos de sueño'
                          : 'No sleep logged'}
                    </small>
                  </div>
                </div>

                {/* Water bar strip for Weekly / Monthly */}
                {timeframe !== 'day' && (
                  <div className="summary-bar-block">
                    <span className="summary-mini-label">
                      {isEs ? 'Vasos de agua por día' : 'Daily water intake'}
                    </span>
                    <div
                      className="summary-mini-bars"
                      style={{
                        gridTemplateColumns: `repeat(${summary.health.dailySeries.length}, minmax(0, 1fr))`,
                      }}
                    >
                      {summary.health.dailySeries.map((d) => {
                        const pct = Math.min(100, Math.round((d.water / 8) * 100));
                        const dt = parseDateKey(d.date);
                        const lbl =
                          timeframe === 'week'
                            ? t.daysShort[dt.getDay()].slice(0, 2)
                            : d.dayNum % 5 === 1 || d.dayNum === summary.health.dailySeries.length
                              ? String(d.dayNum)
                              : '';
                        return (
                          <div
                            key={d.date}
                            className="summary-mini-bar-col"
                            title={`${d.date}: ${d.water}/8`}
                          >
                            <div className="summary-mini-bar-track">
                              <motion.div
                                className={`summary-mini-bar-fill is-water ${d.water >= 8 ? 'is-goal' : ''}`}
                                initial={{ height: 0 }}
                                animate={{ height: `${Math.max(d.water > 0 ? 14 : 6, pct)}%` }}
                                transition={SPRING_GENTLE}
                              />
                            </div>
                            <span>{lbl}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Moods logged in period */}
                <div className="summary-moods-block">
                  <span className="summary-mini-label">
                    {isEs ? 'Estados de ánimo registrados' : 'Recorded moods'}
                  </span>
                  {summary.health.moodEntries.length > 0 ? (
                    <div className="summary-mood-pills">
                      {summary.health.moodEntries.map((m) => {
                        const meta = MOOD_META[m.id];
                        if (!meta) return null;
                        return (
                          <span key={m.id} className="summary-mood-pill">
                            <img src={meta.sprite} alt="" />
                            <span>{meta[state.lang]}</span>
                            <strong>×{m.count}</strong>
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="summary-empty-inline">
                      {isEs
                        ? 'Aún no registras tu estado de ánimo en este periodo.'
                        : 'No mood logged in this period yet.'}
                    </p>
                  )}
                </div>
              </div>

              {/* Habits consistency breakdown */}
              <div className="summary-subcard">
                <div className="summary-subcard-head">
                  <span className="summary-mini-label">
                    <Sparkles size={13} />{' '}
                    {isEs ? 'Constancia de hábitos' : 'Habit consistency'}
                  </span>
                  <strong style={{ color: 'var(--accent-text)', fontSize: '0.88rem' }}>
                    {summary.health.totalHabitChecks} / {summary.health.maxHabitChecks} ({summary.health.habitsPct}%)
                  </strong>
                </div>

                {summary.health.habitBreakdown.length > 0 ? (
                  <div className="summary-habits-list">
                    {summary.health.habitBreakdown.map((h) => (
                      <div key={h.id} className="summary-habit-row">
                        <div className="summary-habit-top">
                          <span>
                            {h.emoji} {h.label}
                          </span>
                          <strong>
                            {h.doneCount}/{h.targetDays} ({h.pct}%)
                          </strong>
                        </div>
                        <div className="progress-track">
                          <motion.div
                            className="progress-fill"
                            initial={{ width: 0 }}
                            animate={{ width: `${h.pct}%` }}
                            transition={SPRING_GENTLE}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="summary-empty-inline">
                    {isEs ? 'No tienes hábitos creados aún.' : 'No habits created yet.'}
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* ===================== BLOQUE 3: RESUMEN DE CALENDARIO Y TAREAS ===================== */}
          <section className="glass-card summary-section-card">
            <div className="summary-section-head">
              <div className="summary-section-title-group">
                <img src={SPRITES.letters} alt="" className="card-mini-sprite" />
                <div>
                  <h2>{isEs ? `Resumen de Calendario (${timeframeLabel})` : `Calendar Summary (${timeframeLabel})`}</h2>
                  <p className="themes-helper-text">
                    {isEs
                      ? 'Cumplimiento de tareas, actividades con hora, prioridades y pendientes del periodo.'
                      : 'Task completion, scheduled activities, priorities, and pending items.'}
                  </p>
                </div>
              </div>
              <SpringButton className="btn-soft" onClick={() => onNavigateTab('calendar')}>
                {isEs ? 'Abrir Calendario' : 'Open Calendar'}
                <ArrowUpRight size={14} />
              </SpringButton>
            </div>

            <div className="summary-cal-stats-row">
              <div className="summary-mini-stat">
                <span className="summary-mini-label">
                  <CheckCircle2 size={13} /> {isEs ? 'Completadas' : 'Completed'}
                </span>
                <strong>
                  {summary.calendar.totalCompleted} / {summary.calendar.totalScheduled}
                </strong>
                <small>{summary.calendar.completionPct}% {isEs ? 'de avance' : 'progress'}</small>
              </div>
              <div className="summary-mini-stat">
                <span className="summary-mini-label">
                  <Clock size={13} /> {isEs ? 'Actividades / Tareas' : 'Activities / Tasks'}
                </span>
                <strong>
                  {summary.calendar.totalActivities} / {summary.calendar.totalTasks}
                </strong>
                <small>
                  {summary.calendar.prioritiesDone}/{summary.calendar.prioritiesSet}{' '}
                  {isEs ? 'prioridades #1' : 'top priorities'}
                </small>
              </div>
              <div className="summary-mini-stat">
                <span className="summary-mini-label">
                  <Bell size={13} /> {isEs ? 'Recordatorios' : 'Reminders'}
                </span>
                <strong>{summary.calendar.totalReminders}</strong>
                <small>
                  {summary.calendar.bestDay
                    ? isEs
                      ? `Mejor día: ${summary.calendar.bestDay.date.slice(5)} (${summary.calendar.bestDay.pct}%)`
                      : `Best day: ${summary.calendar.bestDay.date.slice(5)} (${summary.calendar.bestDay.pct}%)`
                    : isEs
                      ? 'Sin actividad aún'
                      : 'No activity yet'}
                </small>
              </div>
            </div>

            {/* Progress bars across Week or Month */}
            {timeframe !== 'day' && (
              <div className="summary-bar-block" style={{ marginTop: 12 }}>
                <span className="summary-mini-label">
                  {isEs ? 'Cumplimiento diario del calendario (toca un día para abrirlo en Hoy)' : 'Daily calendar completion (tap a day to open in Today)'}
                </span>
                <div
                  className="summary-mini-bars is-clickable"
                  style={{
                    gridTemplateColumns: `repeat(${summary.calendar.dailySeries.length}, minmax(0, 1fr))`,
                  }}
                >
                  {summary.calendar.dailySeries.map((d) => {
                    const dt = parseDateKey(d.date);
                    const lbl =
                      timeframe === 'week'
                        ? t.daysShort[dt.getDay()].slice(0, 2)
                        : d.dayNum % 5 === 1 || d.dayNum === summary.calendar.dailySeries.length
                          ? String(d.dayNum)
                          : '';
                    return (
                      <motion.button
                        key={d.date}
                        type="button"
                        className="summary-mini-bar-col"
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.94 }}
                        transition={SPRING_SNAPPY}
                        onClick={() => onOpenDayInToday(d.date)}
                        title={`${d.date}: ${d.done}/${d.total} (${d.pct}%)`}
                      >
                        <div className="summary-mini-bar-track">
                          <motion.div
                            className={`summary-mini-bar-fill is-cal ${d.total > 0 && d.pct === 100 ? 'is-goal' : ''}`}
                            initial={{ height: 0 }}
                            animate={{ height: `${d.total > 0 ? Math.max(14, d.pct) : 6}%` }}
                            transition={SPRING_GENTLE}
                          />
                        </div>
                        <span>{lbl}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Day items (Daily) OR Pending highlights (Weekly / Monthly) */}
            <div className="summary-subblock">
              <span className="summary-mini-label">
                {timeframe === 'day'
                  ? isEs
                    ? 'Agenda de este día'
                    : "This day's schedule"
                  : isEs
                    ? 'Pendientes en este rango'
                    : 'Pending items in range'}
              </span>
              {timeframe === 'day' ? (
                summary.calendar.dayItemsList.length > 0 ? (
                  <div className="summary-list-compact">
                    {summary.calendar.dayItemsList.map((item) => (
                      <div key={item.id} className={`summary-list-row ${item.done ? 'is-done' : ''}`}>
                        <span className={`summary-status-dot ${item.done ? 'done' : ''}`} />
                        <span className="summary-list-text">
                          {item.kind === 'priority' && (
                            <span className="task-tag" style={{ marginRight: 6 }}>
                              {t.priorityBadge}
                            </span>
                          )}
                          <strong>{item.text}</strong>
                        </span>
                        {item.time && <span className="summary-time-chip">⏰ {item.time}</span>}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="summary-empty-inline">
                    {isEs
                      ? 'No tienes tareas ni actividades agendadas para este día.'
                      : 'No tasks or activities scheduled for this day.'}
                  </p>
                )
              ) : summary.calendar.pendingItems.length > 0 ? (
                <div className="summary-list-compact">
                  {summary.calendar.pendingItems.map((item) => (
                    <button
                      key={`${item.date}-${item.id}`}
                      type="button"
                      className="summary-list-row is-btn"
                      onClick={() => onOpenDayInToday(item.date)}
                    >
                      <span className="summary-date-tag">{item.date.slice(5)}</span>
                      <span className="summary-list-text">
                        <strong>{item.text}</strong>
                      </span>
                      {item.time && <span className="summary-time-chip">⏰ {item.time}</span>}
                      <ArrowUpRight size={14} />
                    </button>
                  ))}
                </div>
              ) : (
                <p className="summary-empty-inline">
                  {summary.calendar.totalScheduled > 0
                    ? isEs
                      ? '¡Todo completado en este rango! Excelente constancia.'
                      : 'Everything completed in this range! Great consistency.'
                    : isEs
                      ? 'Aún no hay tareas agendadas en este periodo.'
                      : 'No tasks scheduled in this period yet.'}
                </p>
              )}
            </div>
          </section>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
