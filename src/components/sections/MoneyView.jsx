import { useState, useMemo, useEffect, useRef } from 'react';
import {
  Plus,
  Trash2,
  ArrowUpCircle,
  ArrowDownCircle,
  ChevronLeft,
  ChevronRight,
  PiggyBank,
  ShieldCheck,
  FileSpreadsheet,
  FileText,
  Sparkles,
  CheckCircle2,
  Calendar as CalendarIcon,
  RotateCcw,
  SlidersHorizontal,
  History,
} from 'lucide-react';
import {
  CURRENCIES,
  parseDateKey,
  shiftDateKey,
} from '../../store/useAgendaStore';
import {
  CURRENCY_META,
  PDF_EXPENSE_CATEGORIES,
  normalizeCurrency,
  formatCurrency,
  isDateInPeriod,
  formatPeriodLabel,
  computePeriodControlData,
  downloadPeriodExcel,
  downloadPeriodCsv,
} from '../../utils/moneyExport';
import { SPRITES } from '../../assets/sprites';

/* ===================== ANIMATED ROLL-UP NUMBER ===================== */
function AnimatedCurrencyValue({ value, currency }) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const startVal = prevRef.current;
    const endVal = value;
    if (Math.abs(endVal - startVal) < 0.001) {
      prevRef.current = endVal;
      return undefined;
    }
    const duration = 500;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(startVal + (endVal - startVal) * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevRef.current = endVal;
        setDisplay(endVal);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value]);

  return <span>{formatCurrency(display, currency)}</span>;
}

/* ===================== HTML5 CANVAS AMBIENT & BURST FX ===================== */
function MoneyCanvasFX({ burstSignal }) {
  const canvasRef = useRef(null);
  const burstParticlesRef = useRef([]);

  useEffect(() => {
    if (!burstSignal || !burstSignal.id) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = canvas.clientWidth || 600;
    const h = canvas.clientHeight || 160;
    const originX = w * (burstSignal.type === 'expense' ? 0.65 : 0.35);
    const originY = h * 0.55;
    const palette =
      burstSignal.type === 'expense'
        ? ['#E76F82', '#F7B267', '#F497A9', '#FFFFFF', '#FCD5CE']
        : ['#34B37E', '#F6C85F', '#7BE3B5', '#FFFFFF', '#A9F0CF'];

    for (let i = 0; i < 34; i++) {
      const angle = (Math.PI * 2 * i) / 34 + (Math.random() - 0.5) * 0.35;
      const speed = 1.8 + Math.random() * 4.4;
      burstParticlesRef.current.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.2,
        size: 3 + Math.random() * 4.5,
        color: palette[i % palette.length],
        life: 1,
        decay: 0.014 + Math.random() * 0.012,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.2,
        shape: i % 3 === 0 ? 'coin' : i % 3 === 1 ? 'star' : 'dot',
      });
    }
  }, [burstSignal]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    let rafId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth || 600;
      height = canvas.clientHeight || 160;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const symbols = ['COP', '$', 'Bs', '✦', '♥'];
    const ambient = Array.from({ length: 16 }, (_, idx) => ({
      x: Math.random() * (width || 600),
      y: Math.random() * (height || 160),
      r: 8 + Math.random() * 9,
      speedY: 0.18 + Math.random() * 0.28,
      driftPhase: Math.random() * Math.PI * 2,
      driftAmp: 0.25 + Math.random() * 0.35,
      alpha: 0.1 + Math.random() * 0.13,
      sym: symbols[idx % symbols.length],
    }));

    const drawStar = (x, y, r, color, alpha) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2;
        ctx.lineTo(x + Math.cos(ang) * r, y + Math.sin(ang) * r);
        ctx.lineTo(
          x + Math.cos(ang + Math.PI / 4) * (r * 0.35),
          y + Math.sin(ang + Math.PI / 4) * (r * 0.35)
        );
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      for (const p of ambient) {
        p.y -= p.speedY;
        p.driftPhase += 0.015;
        p.x += Math.sin(p.driftPhase) * p.driftAmp;
        if (p.y < -20) {
          p.y = height + 20;
          p.x = Math.random() * width;
        }
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(31, 122, 110, 0.26)';
        ctx.stroke();
        ctx.fillStyle = 'rgba(42, 46, 56, 0.65)';
        ctx.font = `700 ${Math.max(8, Math.round(p.r * 0.68))}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.sym, p.x, p.y + 0.5);
        ctx.restore();
      }

      const alive = [];
      for (const b of burstParticlesRef.current) {
        b.x += b.vx;
        b.y += b.vy;
        b.vy += 0.095;
        b.vx *= 0.985;
        b.rot += b.vrot;
        b.life -= b.decay;
        if (b.life > 0) {
          alive.push(b);
          if (b.shape === 'star') {
            drawStar(b.x, b.y, b.size * 1.4, b.color, b.life);
          } else if (b.shape === 'coin') {
            ctx.save();
            ctx.translate(b.x, b.y);
            ctx.rotate(b.rot);
            ctx.globalAlpha = b.life;
            ctx.fillStyle = b.color;
            ctx.beginPath();
            ctx.ellipse(0, 0, b.size * 1.2, b.size * 0.8, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else {
            ctx.save();
            ctx.globalAlpha = b.life;
            ctx.fillStyle = b.color;
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.size * 0.75, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }
      burstParticlesRef.current = alive;
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="money-fx-canvas" aria-hidden="true" />;
}

/* ===================== SVG RADIAL LIQUID GAUGE ===================== */
function LiquidGaugeCard({ idKey, title, pct, amountText, subText, accentColor, softColor, alert = false }) {
  const clamped = Math.max(0, Math.min(100, pct));
  const r = 40;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - clamped / 100);
  const angleRad = ((clamped / 100) * 360 - 90) * (Math.PI / 180);
  const orbX = 52 + Math.cos(angleRad) * r;
  const orbY = 52 + Math.sin(angleRad) * r;
  const fillColor = alert ? '#D6455D' : accentColor;

  return (
    <div className={`money-gauge-card ${alert ? 'is-alert' : ''}`}>
      <div className="money-gauge-ring-wrap compact">
        <svg className="money-gauge-svg" viewBox="0 0 104 104" width="96" height="96">
          <defs>
            <clipPath id={`clip-gauge-${idKey}`}>
              <circle cx="52" cy="52" r="33" />
            </clipPath>
          </defs>
          <g clipPath={`url(#clip-gauge-${idKey})`}>
            <circle cx="52" cy="52" r="33" fill={softColor} />
            <g
              className="money-liquid-level"
              style={{ transform: `translateY(${68 - (clamped / 100) * 66}px)` }}
            >
              <path
                className="money-wave-path wave-back"
                d="M -40 20 Q -20 12, 0 20 T 40 20 T 80 20 T 120 20 T 160 20 L 160 95 L -40 95 Z"
                fill={fillColor}
                opacity="0.22"
              />
              <path
                className="money-wave-path wave-front"
                d="M -40 22 Q -20 29, 0 22 T 40 22 T 80 22 T 120 22 T 160 22 L 160 95 L -40 95 Z"
                fill={fillColor}
                opacity="0.34"
              />
            </g>
          </g>
          <circle cx="52" cy="52" r={r} fill="none" stroke="rgba(120, 100, 130, 0.14)" strokeWidth="6.5" />
          <circle
            cx="52"
            cy="52"
            r={r}
            fill="none"
            stroke={fillColor}
            strokeWidth="6.5"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={dashOffset}
            transform="rotate(-90 52 52)"
            className="money-gauge-arc"
          />
          {clamped > 0 && (
            <circle
              cx={orbX}
              cy={orbY}
              r="4.5"
              fill="#ffffff"
              stroke={fillColor}
              strokeWidth="2.5"
              className="money-gauge-orb"
            />
          )}
        </svg>
        <div className="money-gauge-center">
          <strong>{Math.round(pct)}%</strong>
        </div>
      </div>

      <div className="money-gauge-meta">
        <span className="money-gauge-title">{title}</span>
        <strong className="money-gauge-amount">{amountText}</strong>
        <span className="money-gauge-sub">{subText}</span>
      </div>
    </div>
  );
}

/* ===================== MAIN MONEY VIEW (PDF WORKFLOW + TOP CALENDAR) ===================== */
export default function MoneyView({
  state,
  dateKey,
  todayKey,
  t,
  onAddTransaction,
  onDeleteTransaction,
  onUpdateMoneyPeriod,
  onResetMoneyPeriod,
}) {
  const isEs = state.lang === 'es';
  const effectiveToday = todayKey || dateKey;

  const activePeriod = useMemo(() => {
    if (state.moneyPeriod?.startDate && state.moneyPeriod?.endDate) {
      return state.moneyPeriod;
    }
    return {
      startDate: effectiveToday,
      endDate: shiftDateKey(effectiveToday, 30),
      accounts: {
        COP: { savings: 0, spendBudget: 0 },
        USD: { savings: 0, spendBudget: 0 },
        VES: { savings: 0, spendBudget: 0 },
      },
    };
  }, [state.moneyPeriod, effectiveToday]);

  // Selected day on top calendar (defaults to today -> clean daily detail per PDF rule 5)
  const [selectedDate, setSelectedDate] = useState(() => effectiveToday);
  const initialDt = parseDateKey(selectedDate);
  const [viewYear, setViewYear] = useState(initialDt.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDt.getMonth());

  // Reset/New Period modal drawer
  const [showNewPeriodForm, setShowNewPeriodForm] = useState(false);
  const [newStart, setNewStart] = useState(() => effectiveToday);
  const [newEnd, setNewEnd] = useState(() => shiftDateKey(effectiveToday, 30));
  const [clearOldInRange, setClearOldInRange] = useState(false);

  // Collapsible initial period setup (Step 1 of PDF)
  const [showSetup, setShowSetup] = useState(true);

  // Movement registration form (Step 3 of PDF)
  const [entryType, setEntryType] = useState('expense'); // 'expense' | 'income' | 'savings_add' | 'savings_withdraw'
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('COP');
  const [category, setCategory] = useState(PDF_EXPENSE_CATEGORIES[state.lang]?.[0] || 'Alimentación');
  const [note, setNote] = useState('');

  // Optional past days viewer (PDF rule 5: "los días anteriores se muestran solo bajo solicitud")
  const [showAllPeriodMovements, setShowAllPeriodMovements] = useState(false);

  // Canvas burst & Excel download feedback
  const [burstSignal, setBurstSignal] = useState({ id: 0, type: 'income' });
  const [exportStatus, setExportStatus] = useState('idle');

  const categories = PDF_EXPENSE_CATEGORIES[state.lang] || PDF_EXPENSE_CATEGORIES.es;

  const periodData = useMemo(
    () => computePeriodControlData(state.transactions, activePeriod),
    [state.transactions, activePeriod]
  );

  const periodLabel = useMemo(
    () => formatPeriodLabel(activePeriod, t.months, state.lang),
    [activePeriod, t.months, state.lang]
  );

  // Day colors map for top Calendar
  const dayActivityMap = useMemo(() => {
    const map = {};
    (state.transactions || []).forEach((tr) => {
      if (!tr.date) return;
      if (!map[tr.date]) {
        map[tr.date] = { hasIncome: false, hasExpense: false, count: 0 };
      }
      if (tr.type === 'expense') {
        map[tr.date].hasExpense = true;
      } else {
        map[tr.date].hasIncome = true;
      }
      map[tr.date].count += 1;
    });
    return map;
  }, [state.transactions]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= totalDays; d++) {
      const key = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, key });
    }
    return cells;
  }, [viewYear, viewMonth]);

  // Table 4 rows: ONLY selected day by default (clean daily view per PDF), or full period on request
  const table4Movements = useMemo(() => {
    if (showAllPeriodMovements) {
      return [...periodData.periodTx].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    }
    return (state.transactions || []).filter((tr) => tr.date === selectedDate);
  }, [state.transactions, periodData.periodTx, selectedDate, showAllPeriodMovements]);

  const handleChangeMonth = (delta) => {
    let nextMonth = viewMonth + delta;
    let nextYear = viewYear;
    if (nextMonth < 0) {
      nextMonth = 11;
      nextYear -= 1;
    } else if (nextMonth > 11) {
      nextMonth = 0;
      nextYear += 1;
    }
    setViewMonth(nextMonth);
    setViewYear(nextYear);
  };

  const handleJumpToday = () => {
    const dt = parseDateKey(effectiveToday);
    setSelectedDate(effectiveToday);
    setViewYear(dt.getFullYear());
    setViewMonth(dt.getMonth());
    setShowAllPeriodMovements(false);
  };

  const handleSelectDate = (targetKey) => {
    const dt = parseDateKey(targetKey);
    setSelectedDate(targetKey);
    setViewYear(dt.getFullYear());
    setViewMonth(dt.getMonth());
    setShowAllPeriodMovements(false);
  };

  const handleUpdateAccountInit = (cur, field, rawVal) => {
    const val = Math.max(0, parseFloat(rawVal) || 0);
    onUpdateMoneyPeriod({
      accounts: {
        [cur]: { [field]: val },
      },
    });
  };

  const handleSplitPctAdjust = (cur, nextSavingsPct) => {
    const acc = periodData.accounts[cur];
    const totalBase = acc.baseSavings + acc.baseSpendBudget;
    if (totalBase <= 0) return;
    const pct = Math.max(0, Math.min(100, Number(nextSavingsPct) || 0));
    const nextSav = Number(((totalBase * pct) / 100).toFixed(cur === 'COP' ? 0 : 2));
    const nextSpend = Math.max(0, Number((totalBase - nextSav).toFixed(cur === 'COP' ? 0 : 2)));
    onUpdateMoneyPeriod({
      accounts: {
        [cur]: { savings: nextSav, spendBudget: nextSpend },
      },
    });
  };

  const handleApplyNewPeriod = (e) => {
    e.preventDefault();
    const sDate = newStart || effectiveToday;
    const eDate = newEnd && newEnd >= sDate ? newEnd : sDate;
    onResetMoneyPeriod(sDate, eDate, clearOldInRange);
    handleSelectDate(sDate);
    setShowNewPeriodForm(false);
    setShowSetup(true);
    setBurstSignal({ id: Date.now(), type: 'income' });
  };

  const handleSubmitMovement = (e) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!desc.trim() || Number.isNaN(num) || num <= 0) return;

    const assignedCategory =
      entryType === 'expense'
        ? category
        : entryType === 'income'
          ? isEs
            ? 'Ingreso a presupuesto'
            : 'Budget income'
          : entryType === 'savings_add'
            ? isEs
              ? 'Aporte a ahorros'
              : 'Savings deposit'
            : isEs
              ? 'Retiro de ahorros'
              : 'Savings withdrawal';

    onAddTransaction(desc, num, entryType, assignedCategory, selectedDate, currency, note);
    setBurstSignal({ id: Date.now(), type: entryType });
    setDesc('');
    setAmount('');
    setNote('');
  };

  const handleExportExcel = async () => {
    if (exportStatus === 'exporting') return;
    setExportStatus('exporting');
    try {
      await downloadPeriodExcel({
        transactions: state.transactions,
        moneyPeriod: activePeriod,
        periodLabel,
        userName: state.userName,
        lang: state.lang,
      });
      setExportStatus('done');
      setTimeout(() => setExportStatus('idle'), 2600);
    } catch (err) {
      console.error('Excel export failed:', err);
      downloadPeriodCsv({ transactions: state.transactions, moneyPeriod: activePeriod, lang: state.lang });
      setExportStatus('idle');
    }
  };

  const selectedDateObj = parseDateKey(selectedDate);
  const formattedSelectedDate = `${t.days[selectedDateObj.getDay()]}, ${selectedDateObj.getDate()} ${t.months[selectedDateObj.getMonth()]} ${selectedDateObj.getFullYear()}`;
  const selectedInPeriod = isDateInPeriod(selectedDate, activePeriod);

  const movementTypeBadge = (tp) => {
    if (tp === 'income') return { label: isEs ? 'Ingreso' : 'Income', cls: 'income' };
    if (tp === 'savings_add') return { label: isEs ? 'Ahorro +' : 'Savings +', cls: 'savings' };
    if (tp === 'savings_withdraw') return { label: isEs ? 'Retiro Ahorro' : 'Savings -', cls: 'expense' };
    return { label: isEs ? 'Gasto' : 'Expense', cls: 'expense' };
  };

  return (
    <div className="section-page money-page-animated">
      {/* Animated Hero Banner with HTML5 Canvas Coins & Celebration Physics */}
      <div className="glass-card money-hero-card">
        <MoneyCanvasFX burstSignal={burstSignal} />
        <div className="money-hero-content">
          <div>
            <span className="money-hero-eyebrow">
              <Sparkles size={13} />
              {isEs ? 'Control de Gastos · COP, Binance (USD) y Bolívares' : 'Expense Control · COP, Binance (USD) & Bolívares'}
            </span>
            <h1>{isEs ? 'Control de Gastos COP, Binance y Bolívares' : 'COP, Binance USD & Bolívares Control'}</h1>
            <p>
              {isEs
                ? 'Tres monedas separadas, ahorros protegidos, control diario por calendario y 4 tablas automáticas.'
                : 'Three separate currencies, protected savings, calendar daily tracking, and 4 automatic control tables.'}
            </p>
          </div>
          <img src={SPRITES.soda} alt="Snoopy finanzas" className="page-header-sprite money-hero-snoopy" />
        </div>
      </div>

      {/* TOP SECTION: Interactive Financial Calendar + Custom Period Dates & Reset */}
      <section className="glass-card money-top-calendar-card">
        <div className="money-period-toolbar">
          <div className="money-period-info">
            <span className="money-period-badge">
              <CalendarIcon size={14} />
              {periodLabel}
            </span>
            <div className="money-period-dates-inline">
              <label>
                <span>{isEs ? 'Desde:' : 'From:'}</span>
                <input
                  type="date"
                  className="pill-input money-date-compact"
                  value={activePeriod.startDate}
                  onChange={(e) => {
                    const nextS = e.target.value;
                    if (!nextS) return;
                    onUpdateMoneyPeriod({
                      startDate: nextS,
                      endDate: activePeriod.endDate < nextS ? nextS : activePeriod.endDate,
                    });
                  }}
                />
              </label>
              <label>
                <span>{isEs ? 'Hasta:' : 'To:'}</span>
                <input
                  type="date"
                  className="pill-input money-date-compact"
                  value={activePeriod.endDate}
                  min={activePeriod.startDate}
                  onChange={(e) => {
                    const nextE = e.target.value;
                    if (!nextE) return;
                    onUpdateMoneyPeriod({ endDate: nextE });
                  }}
                />
              </label>
            </div>
          </div>

          <div className="money-period-toolbar-actions">
            <button
              type="button"
              id="btn-new-period"
              className="btn-soft"
              onClick={() => {
                setNewStart(effectiveToday);
                setNewEnd(shiftDateKey(effectiveToday, 30));
                setShowNewPeriodForm((v) => !v);
              }}
            >
              <RotateCcw size={14} />
              {isEs ? 'Nuevo periodo (reiniciar)' : 'New period (reset)'}
            </button>
          </div>
        </div>

        {/* Optional New / Reset Period Form */}
        {showNewPeriodForm && (
          <form className="money-new-period-box" onSubmit={handleApplyNewPeriod}>
            <strong>
              {isEs
                ? 'Iniciar un nuevo periodo con fechas nuevas (reinicia ahorros y presupuesto inicial a 0)'
                : 'Start a fresh period with new dates (resets initial savings & budget to 0)'}
            </strong>
            <div className="money-new-period-row">
              <label>
                <span>{isEs ? 'Fecha inicio' : 'Start date'}</span>
                <input
                  type="date"
                  className="pill-input"
                  value={newStart}
                  onChange={(e) => setNewStart(e.target.value)}
                  required
                />
              </label>
              <label>
                <span>{isEs ? 'Fecha fin' : 'End date'}</span>
                <input
                  type="date"
                  className="pill-input"
                  value={newEnd}
                  min={newStart}
                  onChange={(e) => setNewEnd(e.target.value)}
                  required
                />
              </label>
              <label className="money-clear-check">
                <input
                  type="checkbox"
                  checked={clearOldInRange}
                  onChange={(e) => setClearOldInRange(e.target.checked)}
                />
                <span>
                  {isEs ? 'Limpiar también movimientos previos dentro de estas fechas' : 'Also clear prior entries inside these dates'}
                </span>
              </label>
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              <button type="button" className="btn-soft" onClick={() => setShowNewPeriodForm(false)}>
                {isEs ? 'Cancelar' : 'Cancel'}
              </button>
              <button type="submit" className="btn-primary">
                <RotateCcw size={14} />
                {isEs ? 'Reiniciar con estas fechas' : 'Reset with these dates'}
              </button>
            </div>
          </form>
        )}

        {/* Calendar Month Bar */}
        <div className="money-cal-header" style={{ marginTop: 14 }}>
          <h2 className="card-title" style={{ marginBottom: 0 }}>
            {t.months[viewMonth]} {viewYear}
          </h2>
          <div className="money-cal-nav">
            <button
              type="button"
              className="icon-mini-btn"
              onClick={() => handleChangeMonth(-1)}
              aria-label="Mes anterior"
            >
              <ChevronLeft size={16} />
            </button>
            <button type="button" className="btn-soft money-today-btn" onClick={handleJumpToday}>
              {isEs ? 'Hoy' : 'Today'}
            </button>
            <button
              type="button"
              className="icon-mini-btn"
              onClick={() => handleChangeMonth(1)}
              aria-label="Mes siguiente"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <div className="money-cal-weekdays">
          {t.daysShort.map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>

        <div className="money-cal-grid top-calendar">
          {calendarCells.map((cell, idx) => {
            if (!cell) return <span key={`empty-${idx}`} className="money-cal-empty" />;
            const act = dayActivityMap[cell.key];
            const isSelected = cell.key === selectedDate;
            const isToday = cell.key === effectiveToday;
            const inPeriod = isDateInPeriod(cell.key, activePeriod);
            const statusClass =
              act?.hasIncome && act?.hasExpense
                ? 'has-both'
                : act?.hasIncome
                  ? 'has-income'
                  : act?.hasExpense
                    ? 'has-expense'
                    : '';
            return (
              <button
                key={cell.key}
                type="button"
                className={`money-cal-day ${statusClass} ${inPeriod ? 'in-period' : 'out-period'} ${isSelected ? 'selected' : ''} ${isToday ? 'is-today' : ''}`}
                onClick={() => handleSelectDate(cell.key)}
                title={cell.key}
              >
                <span className="money-cal-num">{cell.day}</span>
                {(act?.hasIncome || act?.hasExpense) && (
                  <span className="money-cal-dots" aria-hidden="true">
                    {act.hasIncome && <i className="dot-income" />}
                    {act.hasExpense && <i className="dot-expense" />}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="money-cal-legend">
          <span>
            <i className="legend-swatch income" />
            {isEs ? 'Ingreso / aporte' : 'Income / deposit'}
          </span>
          <span>
            <i className="legend-swatch expense" />
            {isEs ? 'Gasto registrado' : 'Expense logged'}
          </span>
          <span>
            <i className="legend-swatch both" />
            {isEs ? 'Ingreso y gasto' : 'Both'}
          </span>
          <span className="money-selected-day-tag">
            {isEs ? `Día seleccionado: ${formattedSelectedDate}` : `Selected day: ${formattedSelectedDate}`}
            {!selectedInPeriod && (
              <em style={{ marginLeft: 6, color: '#C43A4D', fontStyle: 'normal' }}>
                ({isEs ? 'fuera del rango del periodo' : 'outside period range'})
              </em>
            )}
          </span>
        </div>
      </section>

      {/* STEP 1 (PDF): Inicializar / Ajustar Montos Iniciales del Periodo (Ahorros protegidos vs Presupuesto Inicial) */}
      <section className="glass-card">
        <div className="money-setup-head">
          <div>
            <h2 className="card-title" style={{ marginBottom: 4 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <SlidersHorizontal size={17} color="var(--accent)" />
                {isEs ? '1. Montos iniciales del periodo (Ahorros y Presupuesto)' : '1. Initial Period Balances (Savings & Budget)'}
              </span>
            </h2>
            <p className="themes-helper-text">
              {isEs
                ? 'Separa tus Ahorros (fondo protegido que no se descuenta con gastos diarios) del Presupuesto para gastar en cada moneda.'
                : 'Keep Savings protected from daily expenses and set your initial Spend Budget for each currency.'}
            </p>
          </div>
          <button type="button" className="btn-soft" onClick={() => setShowSetup((v) => !v)}>
            {showSetup ? (isEs ? 'Ocultar configuración' : 'Hide setup') : isEs ? 'Editar montos iniciales' : 'Edit initial amounts'}
          </button>
        </div>

        {showSetup && (
          <div className="money-init-grid">
            {CURRENCIES.map((cur) => {
              const meta = CURRENCY_META[cur];
              const acc = periodData.accounts[cur];
              const totalBase = acc.baseSavings + acc.baseSpendBudget;
              const baseSavPct = totalBase > 0 ? Math.round((acc.baseSavings / totalBase) * 100) : 0;
              const baseSpendPct = totalBase > 0 ? 100 - baseSavPct : 0;

              return (
                <div key={cur} className="money-init-card">
                  <div className="money-init-card-head">
                    <span className="money-cur-pill" style={{ background: meta.softBg, color: meta.tint }}>
                      {meta.flag} {meta.accountName[state.lang]}
                    </span>
                    <span className="money-protected-badge" title={isEs ? 'Ahorro protegido' : 'Protected savings'}>
                      <ShieldCheck size={13} /> {baseSavPct}%
                    </span>
                  </div>

                  <div className="money-init-field">
                    <label htmlFor={`init-sav-${cur}`}>
                      <PiggyBank size={13} />
                      {isEs ? 'Ahorros (Protegido)' : 'Savings (Protected)'}
                    </label>
                    <div className="money-exact-row">
                      <input
                        id={`init-sav-${cur}`}
                        type="number"
                        min="0"
                        step={cur === 'COP' ? '1000' : '0.01'}
                        className="pill-input"
                        value={acc.baseSavings || ''}
                        placeholder="0"
                        onChange={(e) => handleUpdateAccountInit(cur, 'savings', e.target.value)}
                      />
                      <span className="money-pct-chip save">{baseSavPct}%</span>
                    </div>
                  </div>

                  <div className="money-init-field">
                    <label htmlFor={`init-spend-${cur}`}>
                      {isEs ? 'Presupuesto para gastar' : 'Spend budget'}
                    </label>
                    <div className="money-exact-row">
                      <input
                        id={`init-spend-${cur}`}
                        type="number"
                        min="0"
                        step={cur === 'COP' ? '1000' : '0.01'}
                        className="pill-input"
                        value={acc.baseSpendBudget || ''}
                        placeholder="0"
                        onChange={(e) => handleUpdateAccountInit(cur, 'spendBudget', e.target.value)}
                      />
                      <span className="money-pct-chip spend">{baseSpendPct}%</span>
                    </div>
                  </div>

                  {totalBase > 0 && (
                    <div className="money-mini-split-wrap">
                      <div className="money-split-bar-track compact">
                        <div className="money-split-fill-save" style={{ width: `${baseSavPct}%` }} />
                        <div className="money-split-fill-spend" style={{ width: `${baseSpendPct}%` }} />
                        <input
                          type="range"
                          min="0"
                          max="100"
                          step="1"
                          value={baseSavPct}
                          onChange={(e) => handleSplitPctAdjust(cur, e.target.value)}
                          className="money-split-range-input"
                          aria-label={`Ajustar porcentaje ahorro/gasto ${cur}`}
                        />
                      </div>
                      <span className="money-init-total-line">
                        {isEs ? 'Total Inicial:' : 'Initial Total:'}{' '}
                        <strong>{formatCurrency(acc.totalInitial, cur)}</strong>
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* STEP 2 (PDF): Registrar Movimiento del Día Seleccionado */}
      <section className="glass-card money-register-card">
        <div className="money-register-head">
          <div>
            <h2 className="card-title" style={{ marginBottom: 4 }}>
              {isEs ? `2. Registrar movimiento · ${formattedSelectedDate}` : `2. Log movement · ${formattedSelectedDate}`}
            </h2>
            <p className="themes-helper-text">
              {entryType === 'expense'
                ? isEs
                  ? 'Descuento protegido: los gastos cotidianos se descuentan únicamente de Para Gastar (Disponible), nunca de Ahorros.'
                  : 'Protected rule: daily expenses deduct only from Available to Spend, never from Savings.'
                : entryType === 'income'
                  ? isEs
                    ? 'Suma un ingreso adicional a tu saldo Para Gastar (Disponible) de la moneda elegida.'
                    : 'Adds income to your Available to Spend balance for the chosen currency.'
                  : isEs
                    ? 'Ajuste explícito sobre tu fondo protegido de Ahorros.'
                    : 'Explicit adjustment to your protected Savings fund.'}
            </p>
          </div>
        </div>

        <div className="money-entry-tabs four-tabs" role="tablist">
          {[
            { id: 'expense', label: isEs ? 'Gasto diario' : 'Daily expense', icon: ArrowDownCircle, cls: 'expense' },
            { id: 'income', label: isEs ? 'Ingreso (Para Gastar)' : 'Income (To Spend)', icon: ArrowUpCircle, cls: 'income' },
            { id: 'savings_add', label: isEs ? 'Aportar a Ahorros' : 'Add to Savings', icon: PiggyBank, cls: 'savings' },
            { id: 'savings_withdraw', label: isEs ? 'Retiro de Ahorros' : 'Withdraw Savings', icon: ShieldCheck, cls: 'withdraw' },
          ].map(({ id, label, icon: Icon, cls }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={entryType === id}
              className={`money-entry-tab ${cls} ${entryType === id ? 'active' : ''}`}
              onClick={() => setEntryType(id)}
            >
              <Icon size={15} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <form className="money-entry-form" onSubmit={handleSubmitMovement} style={{ marginTop: 12 }}>
          <div className="money-form-row three-col">
            <input
              type="text"
              id="input-money-desc"
              className="pill-input"
              placeholder={
                entryType === 'expense'
                  ? isEs
                    ? 'Concepto del gasto (ej. Almuerzo, Uber, Café...)'
                    : 'Expense concept (e.g. Lunch, Uber, Coffee...)'
                  : isEs
                    ? 'Concepto (ej. Pago, abono a reserva...)'
                    : 'Concept (e.g. Payment, savings deposit...)'
              }
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
            />

            <input
              type="number"
              id="input-money-amount"
              step="0.01"
              min="0"
              className="pill-input"
              placeholder={isEs ? 'Monto exacto' : 'Exact amount'}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />

            <select
              id="select-money-currency"
              className="pill-select"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              aria-label="Cuenta / Moneda"
            >
              {CURRENCIES.map((cur) => (
                <option key={cur} value={cur}>
                  {CURRENCY_META[cur].flag} {CURRENCY_META[cur].accountName[state.lang]}
                </option>
              ))}
            </select>
          </div>

          <div className="money-form-row with-btn">
            {entryType === 'expense' && (
              <select
                className="pill-select"
                style={{ minWidth: 190 }}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                aria-label="Categoría"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            )}
            <input
              type="text"
              className="pill-input"
              placeholder={isEs ? 'Nota adicional (opcional)...' : 'Additional note (optional)...'}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <button
              type="submit"
              id="btn-money-submit"
              className={`btn-primary money-submit-btn ${entryType === 'expense' || entryType === 'savings_withdraw' ? 'expense' : 'income'}`}
            >
              <Plus size={16} />
              {isEs ? 'Registrar' : 'Record'}
            </button>
          </div>
        </form>
      </section>

      {/* ==================== TABLA 1 (PDF) ==================== */}
      <section className="glass-card pdf-table-card">
        <div className="pdf-table-head">
          <h2>{isEs ? 'Tabla 1. Distribución General por Cuenta y Moneda' : 'Table 1. General Account & Currency Distribution'}</h2>
          <span className="pdf-table-chip">
            <ShieldCheck size={13} />
            {isEs ? 'Ahorros protegidos' : 'Protected savings'}
          </span>
        </div>
        <div className="pdf-table-scroll">
          <table className="pdf-control-table">
            <thead>
              <tr>
                <th>{isEs ? 'Cuenta / Moneda' : 'Account / Currency'}</th>
                <th>{isEs ? 'Ahorros' : 'Savings'}</th>
                <th>{isEs ? 'Para Gastar (Disponible)' : 'Available to Spend'}</th>
                <th>{isEs ? 'Total Inicial' : 'Initial Total'}</th>
                <th>{isEs ? 'Total Actualizado' : 'Updated Total'}</th>
              </tr>
            </thead>
            <tbody>
              {CURRENCIES.map((cur) => {
                const a = periodData.accounts[cur];
                const meta = CURRENCY_META[cur];
                return (
                  <tr key={cur}>
                    <td className="pdf-col-account">
                      <span className="money-cur-pill compact" style={{ background: meta.softBg, color: meta.tint }}>
                        {meta.flag}
                      </span>
                      <strong>{meta.accountName[state.lang]}</strong>
                    </td>
                    <td className="pdf-col-savings">
                      <AnimatedCurrencyValue value={a.currentSavings} currency={cur} />
                    </td>
                    <td className={a.spendRemaining < 0 ? 'pdf-col-danger' : 'pdf-col-available'}>
                      <AnimatedCurrencyValue value={a.spendRemaining} currency={cur} />
                    </td>
                    <td>
                      <AnimatedCurrencyValue value={a.totalInitial} currency={cur} />
                    </td>
                    <td className="pdf-col-bold">
                      <AnimatedCurrencyValue value={a.totalUpdated} currency={cur} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* ==================== TABLA 2 (PDF) + ANIMATED LIQUID GAUGES ==================== */}
      <section className="glass-card pdf-table-card">
        <div className="pdf-table-head">
          <h2>{isEs ? 'Tabla 2. Control de Presupuesto para Gastar' : 'Table 2. Spending Budget Control'}</h2>
          <span className="pdf-table-chip">{periodLabel}</span>
        </div>
        <div className="pdf-table-scroll">
          <table className="pdf-control-table">
            <thead>
              <tr>
                <th>{isEs ? 'Cuenta / Moneda' : 'Account / Currency'}</th>
                <th>{isEs ? 'Presupuesto Inicial' : 'Initial Budget'}</th>
                <th>{isEs ? 'Total Gastado (Periodo)' : 'Total Spent (Period)'}</th>
                <th>{isEs ? 'Saldo Restante' : 'Remaining Balance'}</th>
              </tr>
            </thead>
            <tbody>
              {CURRENCIES.map((cur) => {
                const a = periodData.accounts[cur];
                const meta = CURRENCY_META[cur];
                return (
                  <tr key={cur}>
                    <td className="pdf-col-account">
                      <span className="money-cur-pill compact" style={{ background: meta.softBg, color: meta.tint }}>
                        {meta.flag}
                      </span>
                      <strong>{meta.accountName[state.lang]}</strong>
                    </td>
                    <td>
                      <AnimatedCurrencyValue value={a.spendBudgetInitial} currency={cur} />
                    </td>
                    <td className="pdf-col-spent">
                      <AnimatedCurrencyValue value={a.totalSpent} currency={cur} />
                    </td>
                    <td className={`pdf-col-bold ${a.spendRemaining < 0 ? 'pdf-col-danger' : 'pdf-col-savings'}`}>
                      <AnimatedCurrencyValue value={a.spendRemaining} currency={cur} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* 3 Animated SVG Liquid Wave Gauges — one per currency */}
        <div className="money-gauges-grid three-gauges" style={{ marginTop: 16 }}>
          {CURRENCIES.map((cur) => {
            const a = periodData.accounts[cur];
            const meta = CURRENCY_META[cur];
            return (
              <LiquidGaugeCard
                key={cur}
                idKey={cur}
                title={`${meta.flag} ${meta.short} · ${isEs ? 'Gastado' : 'Spent'}`}
                pct={a.spendUsedPct}
                amountText={formatCurrency(a.spendRemaining, cur)}
                subText={
                  a.spendRemaining >= 0
                    ? isEs
                      ? `Saldo restante de ${formatCurrency(a.spendBudgetInitial, cur)}`
                      : `Left of ${formatCurrency(a.spendBudgetInitial, cur)}`
                    : isEs
                      ? `Excedido en ${formatCurrency(Math.abs(a.spendRemaining), cur)}`
                      : `Over by ${formatCurrency(Math.abs(a.spendRemaining), cur)}`
                }
                accentColor={a.spendUsedPct >= 80 ? '#E59A3C' : meta.tint}
                softColor={a.spendUsedPct > 100 ? 'rgba(214, 69, 93, 0.14)' : meta.softBg}
                alert={a.spendUsedPct > 100}
              />
            );
          })}
        </div>
      </section>

      {/* ==================== TABLA 3 (PDF) ==================== */}
      <section className="glass-card pdf-table-card">
        <div className="pdf-table-head">
          <h2>{isEs ? 'Tabla 3. Resumen de Gastos por Día (Ordenado Cronológicamente)' : 'Table 3. Daily Expense Summary (Chronological)'}</h2>
          <span className="pdf-table-chip">
            {periodData.dailySummaryRows.length} {isEs ? 'días con gasto' : 'days with expenses'}
          </span>
        </div>
        <div className="pdf-table-scroll">
          <table className="pdf-control-table">
            <thead>
              <tr>
                <th>{isEs ? 'Día del Periodo' : 'Period Day'}</th>
                <th>{isEs ? 'Gastado en COP' : 'Spent in COP'}</th>
                <th>{isEs ? 'Gastado en Binance (USD)' : 'Spent in Binance (USD)'}</th>
                <th>{isEs ? 'Gastado en Bolívares (Bs)' : 'Spent in Bolívares (Bs)'}</th>
              </tr>
            </thead>
            <tbody>
              {periodData.dailySummaryRows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="pdf-empty-row">
                    {isEs
                      ? 'Aún no hay gastos registrados en este periodo.'
                      : 'No expenses recorded in this period yet.'}
                  </td>
                </tr>
              ) : (
                periodData.dailySummaryRows.map((row) => (
                  <tr
                    key={row.date}
                    className={`pdf-clickable-row ${row.date === selectedDate ? 'is-selected-row' : ''}`}
                    onClick={() => handleSelectDate(row.date)}
                  >
                    <td className="pdf-col-bold">{row.date}</td>
                    <td>{formatCurrency(row.COP, 'COP')}</td>
                    <td>{formatCurrency(row.USD, 'USD')}</td>
                    <td>{formatCurrency(row.VES, 'VES')}</td>
                  </tr>
                ))
              )}
              <tr className="pdf-total-row">
                <td>{isEs ? 'Total Acumulado' : 'Accumulated Total'}</td>
                <td>{formatCurrency(periodData.dailyTotals.COP, 'COP')}</td>
                <td>{formatCurrency(periodData.dailyTotals.USD, 'USD')}</td>
                <td>{formatCurrency(periodData.dailyTotals.VES, 'VES')}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* ==================== TABLA 4 (PDF) ==================== */}
      <section className="glass-card pdf-table-card">
        <div className="pdf-table-head">
          <div>
            <h2>
              {showAllPeriodMovements
                ? isEs
                  ? 'Tabla 4. Historial Completo de Movimientos del Periodo'
                  : 'Table 4. Full Period Movements History'
                : isEs
                  ? `Tabla 4. Registro de Movimientos del Día (${selectedDate})`
                  : `Table 4. Daily Movements (${selectedDate})`}
            </h2>
            <p className="themes-helper-text" style={{ marginTop: 2 }}>
              {showAllPeriodMovements
                ? isEs
                  ? 'Mostrando todos los días guardados en el periodo actual.'
                  : 'Showing all saved days in the active period.'
                : isEs
                  ? 'Solo muestra el día seleccionado para mantener limpieza visual; los días anteriores se conservan en tu calendario.'
                  : 'Shows only the selected day for visual clarity; previous days remain stored on your calendar.'}
            </p>
          </div>
          <button
            type="button"
            className="btn-soft"
            onClick={() => setShowAllPeriodMovements((v) => !v)}
          >
            <History size={14} />
            {showAllPeriodMovements
              ? isEs
                ? 'Ver solo el día seleccionado'
                : 'Selected day only'
              : isEs
                ? 'Consultar días anteriores'
                : 'View previous days'}
          </button>
        </div>

        <div className="pdf-table-scroll">
          <table className="pdf-control-table">
            <thead>
              <tr>
                <th>{isEs ? 'Día' : 'Day'}</th>
                <th>{isEs ? 'Concepto' : 'Concept'}</th>
                <th>{isEs ? 'Categoría' : 'Category'}</th>
                <th>{isEs ? 'Cuenta / Moneda' : 'Account / Currency'}</th>
                <th>{isEs ? 'Monto' : 'Amount'}</th>
                <th aria-label="Acciones" />
              </tr>
            </thead>
            <tbody>
              {table4Movements.length === 0 ? (
                <tr>
                  <td colSpan={6} className="pdf-empty-row">
                    <div className="pdf-empty-inline">
                      <img src={SPRITES.curious} alt="" style={{ width: 42, height: 42, objectFit: 'contain' }} />
                      <span>
                        {isEs
                          ? 'Sin movimientos registrados para este día. Usa el formulario arriba para anotar un gasto o ingreso.'
                          : 'No movements recorded for this day. Use the form above to log an expense or income.'}
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                table4Movements.map((tr) => {
                  const cur = normalizeCurrency(tr.currency);
                  const meta = CURRENCY_META[cur];
                  const badge = movementTypeBadge(tr.type);
                  const isNeg = tr.type === 'expense' || tr.type === 'savings_withdraw';
                  return (
                    <tr key={tr.id} className="pdf-movement-row">
                      <td style={{ whiteSpace: 'nowrap' }}>{tr.date}</td>
                      <td>
                        <strong>{tr.desc}</strong>
                        {tr.note && <div className="pdf-row-note">{tr.note}</div>}
                      </td>
                      <td>
                        <span className="pill-tag">{tr.category || 'Otros'}</span>
                      </td>
                      <td>
                        <span className="money-cur-pill compact" style={{ background: meta.softBg, color: meta.tint }}>
                          {meta.flag} {meta.short}
                        </span>
                        <span className={`pdf-type-pill ${badge.cls}`}>{badge.label}</span>
                      </td>
                      <td className={`pdf-col-bold ${isNeg ? 'pdf-col-danger' : 'pdf-col-savings'}`} style={{ whiteSpace: 'nowrap' }}>
                        {isNeg ? '-' : '+'}
                        {formatCurrency(tr.amount, cur)}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="delete-btn"
                          onClick={() => onDeleteTransaction(tr.id)}
                          aria-label="Eliminar movimiento"
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bottom Spreadsheet Download Card (Excel .xlsx with exact 4 PDF tables + CSV) */}
      <section className="glass-card money-export-card">
        <div className="money-export-info">
          <img src={SPRITES.letters} alt="Snoopy hoja de cálculo" className="money-export-sprite" />
          <div>
            <h2>{isEs ? 'Descargar hoja de cálculo del periodo' : 'Download period spreadsheet'}</h2>
            <p>
              {isEs
                ? 'Genera un archivo Excel (.xlsx) con las 4 tablas exactas del manual (Distribución General, Control Presupuesto, Resumen por Día y Movimientos), listo para Excel o Google Sheets.'
                : 'Generates a 4-sheet Excel (.xlsx) workbook with all 4 control tables, ready for Excel or Google Sheets.'}
            </p>
          </div>
        </div>

        <div className="money-export-actions">
          <button
            type="button"
            id="btn-download-excel"
            className={`btn-primary money-excel-btn ${exportStatus === 'done' ? 'is-done' : ''}`}
            onClick={handleExportExcel}
            disabled={exportStatus === 'exporting'}
          >
            {exportStatus === 'done' ? <CheckCircle2 size={17} /> : <FileSpreadsheet size={17} />}
            <span>
              {exportStatus === 'exporting'
                ? isEs
                  ? 'Generando hoja...'
                  : 'Building sheet...'
                : exportStatus === 'done'
                  ? isEs
                    ? '¡Hoja .xlsx descargada!'
                    : 'Spreadsheet downloaded!'
                  : isEs
                    ? 'Descargar Excel (.xlsx)'
                    : 'Download Excel (.xlsx)'}
            </span>
          </button>

          <button
            type="button"
            id="btn-download-csv"
            className="btn-soft"
            onClick={() => downloadPeriodCsv({ transactions: state.transactions, moneyPeriod: activePeriod, lang: state.lang })}
          >
            <FileText size={16} />
            <span>CSV</span>
          </button>
        </div>
      </section>
    </div>
  );
}
