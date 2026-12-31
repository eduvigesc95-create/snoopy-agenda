import { useState, useMemo, useEffect, useRef } from 'react';
import {
  Plus,
  Trash2,
  ArrowUpCircle,
  ArrowDownCircle,
  ChevronLeft,
  ChevronRight,
  PiggyBank,
  Wallet,
  TrendingUp,
  Receipt,
  FileSpreadsheet,
  FileText,
  Sparkles,
  CheckCircle2,
  Calendar as CalendarIcon,
  StickyNote,
} from 'lucide-react';
import {
  CURRENCIES,
  parseDateKey,
} from '../../store/useAgendaStore';
import {
  CURRENCY_META,
  normalizeCurrency,
  formatCurrency,
  computeCurrencySummary,
  downloadMoneyExcel,
  downloadMoneyCsv,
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
    const duration = 520;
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
    const h = canvas.clientHeight || 180;
    const originX = w * (burstSignal.type === 'income' ? 0.35 : 0.65);
    const originY = h * 0.55;
    const palette =
      burstSignal.type === 'income'
        ? ['#47C287', '#F6C85F', '#7BE3B5', '#FFFFFF', '#A9F0CF']
        : ['#E76F82', '#F7B267', '#F497A9', '#FFFFFF', '#FCD5CE'];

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

    const symbols = ['$', 'Bs', '✦', 'COP', '♥'];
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

      // Ambient drifting pastel coins & sparkles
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
        ctx.strokeStyle = 'rgba(196, 40, 104, 0.25)';
        ctx.stroke();
        ctx.fillStyle = 'rgba(60, 35, 55, 0.65)';
        ctx.font = `700 ${Math.max(8, Math.round(p.r * 0.72))}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.sym, p.x, p.y + 0.5);
        ctx.restore();
      }

      // Physics celebration burst particles
      const alive = [];
      for (const b of burstParticlesRef.current) {
        b.x += b.vx;
        b.y += b.vy;
        b.vy += 0.095; // gravity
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
function LiquidGaugeCard({ title, pct, amountText, subText, accentColor, softColor, alert = false }) {
  const clamped = Math.max(0, Math.min(100, pct));
  const r = 42;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - clamped / 100);
  const angleRad = ((clamped / 100) * 360 - 90) * (Math.PI / 180);
  const orbX = 54 + Math.cos(angleRad) * r;
  const orbY = 54 + Math.sin(angleRad) * r;
  const fillColor = alert ? '#D6455D' : accentColor;

  return (
    <div className={`money-gauge-card ${alert ? 'is-alert' : ''}`}>
      <div className="money-gauge-ring-wrap">
        <svg className="money-gauge-svg" viewBox="0 0 108 108" width="108" height="108">
          <defs>
            <clipPath id={`clip-${title.replace(/\s+/g, '')}`}>
              <circle cx="54" cy="54" r="35" />
            </clipPath>
          </defs>
          {/* Liquid Wave Backdrop inside circle */}
          <g clipPath={`url(#clip-${title.replace(/\s+/g, '')})`}>
            <circle cx="54" cy="54" r="35" fill={softColor} />
            <g
              className="money-liquid-level"
              style={{ transform: `translateY(${72 - (clamped / 100) * 70}px)` }}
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
          {/* Track */}
          <circle
            cx="54"
            cy="54"
            r={r}
            fill="none"
            stroke="rgba(120, 100, 130, 0.14)"
            strokeWidth="7"
          />
          {/* Animated Progress Arc */}
          <circle
            cx="54"
            cy="54"
            r={r}
            fill="none"
            stroke={fillColor}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={dashOffset}
            transform="rotate(-90 54 54)"
            className="money-gauge-arc"
          />
          {/* Glowing Orbiting Marker Dot */}
          {clamped > 0 && (
            <circle
              cx={orbX}
              cy={orbY}
              r="5"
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

/* ===================== MAIN MONEY VIEW ===================== */
export default function MoneyView({
  state,
  dateKey,
  todayKey,
  t,
  onAddTransaction,
  onDeleteTransaction,
  onUpdateMoneyBudget,
}) {
  const isEs = state.lang === 'es';
  const s = t.sections.money;
  const effectiveToday = todayKey || dateKey;

  // Always default selected date to today so every new day starts with a fresh notepad
  const [selectedDate, setSelectedDate] = useState(() => effectiveToday || dateKey);
  const initialDt = parseDateKey(selectedDate);
  const [viewYear, setViewYear] = useState(initialDt.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDt.getMonth());

  // Active currency focus for budget sliders & default form currency
  const [focusCurrency, setFocusCurrency] = useState('USD');

  // Form states for selected day
  const [entryMode, setEntryMode] = useState('expense'); // 'expense' | 'income'
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [category, setCategory] = useState('Comida');
  const [note, setNote] = useState('');

  // History filter
  const [histCurrency, setHistCurrency] = useState('ALL');
  const [histType, setHistType] = useState('ALL');

  // Canvas particle burst & export feedback
  const [burstSignal, setBurstSignal] = useState({ id: 0, type: 'income' });
  const [exportStatus, setExportStatus] = useState('idle'); // 'idle' | 'exporting' | 'done'

  // Compute independent summaries for USD, COP, VES
  const summaries = useMemo(() => {
    const map = {};
    CURRENCIES.forEach((cur) => {
      map[cur] = computeCurrencySummary(state.transactions, state.moneyBudgets, cur);
    });
    return map;
  }, [state.transactions, state.moneyBudgets]);

  const activeSummary = summaries[focusCurrency];

  // Build day status map for calendar coloring (income vs expense vs both)
  const dayActivityMap = useMemo(() => {
    const map = {};
    (state.transactions || []).forEach((tr) => {
      if (!tr.date) return;
      if (!map[tr.date]) {
        map[tr.date] = { hasIncome: false, hasExpense: false, count: 0 };
      }
      if (tr.type === 'income') map[tr.date].hasIncome = true;
      if (tr.type === 'expense') map[tr.date].hasExpense = true;
      map[tr.date].count += 1;
    });
    return map;
  }, [state.transactions]);

  // Calendar grid cells for viewYear / viewMonth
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

  // Transactions strictly for the selected day (resets automatically when a new day starts!)
  const selectedDayTransactions = useMemo(
    () => (state.transactions || []).filter((tr) => tr.date === selectedDate),
    [state.transactions, selectedDate]
  );

  const selectedDayExpenses = selectedDayTransactions.filter((tr) => tr.type === 'expense');
  const selectedDayIncomes = selectedDayTransactions.filter((tr) => tr.type === 'income');

  // Daily subtotals per currency for selected day
  const selectedDayTotals = useMemo(() => {
    const res = {};
    CURRENCIES.forEach((cur) => {
      const inc = selectedDayIncomes
        .filter((x) => normalizeCurrency(x.currency) === cur)
        .reduce((a, b) => a + (Number(b.amount) || 0), 0);
      const exp = selectedDayExpenses
        .filter((x) => normalizeCurrency(x.currency) === cur)
        .reduce((a, b) => a + (Number(b.amount) || 0), 0);
      if (inc > 0 || exp > 0) {
        res[cur] = { inc, exp };
      }
    });
    return res;
  }, [selectedDayIncomes, selectedDayExpenses]);

  // Filtered monthly/all history
  const filteredHistory = useMemo(() => {
    return [...(state.transactions || [])]
      .filter((tr) => {
        if (histCurrency !== 'ALL' && normalizeCurrency(tr.currency) !== histCurrency) return false;
        if (histType !== 'ALL' && tr.type !== histType) return false;
        return true;
      })
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  }, [state.transactions, histCurrency, histType]);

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
  };

  const handleSubmitEntry = (e) => {
    e.preventDefault();
    const numeric = parseFloat(amount);
    if (!desc.trim() || Number.isNaN(numeric) || numeric <= 0) return;

    onAddTransaction(
      desc,
      numeric,
      entryMode,
      entryMode === 'income' ? (category || (isEs ? 'Ingreso' : 'Income')) : category,
      selectedDate,
      currency,
      note
    );

    setFocusCurrency(currency);
    setBurstSignal({ id: Date.now(), type: entryMode });
    setDesc('');
    setAmount('');
    setNote('');
  };

  // Budget slider & amount handlers (syncing % <-> exact amount seamlessly!)
  const handleSavingsPctSlider = (nextPct) => {
    const clamped = Math.max(0, Math.min(100, Math.round(Number(nextPct) || 0)));
    onUpdateMoneyBudget(focusCurrency, {
      mode: 'percent',
      savingsPct: clamped,
      savingsFixed: null,
      spendFixed: null,
    });
  };

  const handleSavingsAmountChange = (rawVal) => {
    const num = Math.max(0, parseFloat(rawVal) || 0);
    const inc = activeSummary.totalIncome;
    const derivedPct = inc > 0 ? Math.max(0, Math.min(100, Math.round((num / inc) * 100))) : activeSummary.savingsPct;
    onUpdateMoneyBudget(focusCurrency, {
      mode: 'amount',
      savingsFixed: num,
      savingsPct: derivedPct,
      spendFixed: inc > 0 ? Math.max(0, Number((inc - num).toFixed(2))) : activeSummary.spendBudget,
    });
  };

  const handleSpendAmountChange = (rawVal) => {
    const num = Math.max(0, parseFloat(rawVal) || 0);
    const inc = activeSummary.totalIncome;
    const derivedSav = inc > 0 ? Math.max(0, Number((inc - num).toFixed(2))) : activeSummary.savingsBudget;
    const derivedPct = inc > 0 ? Math.max(0, Math.min(100, Math.round((derivedSav / inc) * 100))) : activeSummary.savingsPct;
    onUpdateMoneyBudget(focusCurrency, {
      mode: 'amount',
      spendFixed: num,
      savingsFixed: derivedSav,
      savingsPct: derivedPct,
    });
  };

  const handleExportExcel = async () => {
    if (exportStatus === 'exporting') return;
    setExportStatus('exporting');
    try {
      await downloadMoneyExcel({
        transactions: state.transactions,
        moneyBudgets: state.moneyBudgets,
        userName: state.userName,
        lang: state.lang,
      });
      setExportStatus('done');
      setTimeout(() => setExportStatus('idle'), 2600);
    } catch (err) {
      console.error('Excel export failed:', err);
      downloadMoneyCsv({ transactions: state.transactions, lang: state.lang });
      setExportStatus('idle');
    }
  };

  const selectedDateObj = parseDateKey(selectedDate);
  const formattedSelectedDate = `${t.days[selectedDateObj.getDay()]}, ${selectedDateObj.getDate()} ${t.months[selectedDateObj.getMonth()]} ${selectedDateObj.getFullYear()}`;
  const isViewingToday = selectedDate === effectiveToday;

  const expenseCategories = isEs
    ? ['Comida', 'Transporte', 'Gustos', 'Hogar', 'Salud', 'Compras', 'Servicios', 'General']
    : ['Food', 'Transport', 'Treats', 'Home', 'Health', 'Shopping', 'Bills', 'General'];

  const incomeCategories = isEs
    ? ['Sueldo / Quincena', 'Ventas', 'Freelance', 'Regalo', 'Ahorro', 'Otro ingreso']
    : ['Salary', 'Sales', 'Freelance', 'Gift', 'Savings', 'Other income'];

  return (
    <div className="section-page money-page-animated">
      {/* Animated Hero Header with HTML5 Canvas Coins & Celebration Physics */}
      <div className="glass-card money-hero-card">
        <MoneyCanvasFX burstSignal={burstSignal} />
        <div className="money-hero-content">
          <div>
            <span className="money-hero-eyebrow">
              <Sparkles size={13} />
              {isEs ? 'USD · COP · Bolívares por separado' : 'USD · COP · VES independent ledgers'}
            </span>
            <h1>{s.title}</h1>
            <p>{s.sub}</p>
          </div>
          <img src={SPRITES.soda} alt="Snoopy finanzas" className="page-header-sprite money-hero-snoopy" />
        </div>
      </div>

      {/* 4 Animated Multi-Currency KPI Cards (USD, COP, VES independently in each!) */}
      <div className="money-kpi-grid">
        {[
          {
            key: 'income',
            title: isEs ? 'Ingreso total' : 'Total income',
            icon: TrendingUp,
            tone: 'mint',
            getter: (m) => m.totalIncome,
            sub: () => (isEs ? 'Acumulado' : 'Accumulated'),
          },
          {
            key: 'savings',
            title: isEs ? 'Presupuesto de ahorro' : 'Savings budget',
            icon: PiggyBank,
            tone: 'sky',
            getter: (m) => m.savingsBudget,
            sub: (m) => `${m.savingsPct}%`,
          },
          {
            key: 'spendBudget',
            title: isEs ? 'Presupuesto para gastar' : 'Spend budget',
            icon: Wallet,
            tone: 'amber',
            getter: (m) => m.spendBudget,
            sub: (m) =>
              isEs
                ? `Queda ${formatCurrency(m.remainingSpend, m.currency)}`
                : `Left ${formatCurrency(m.remainingSpend, m.currency)}`,
          },
          {
            key: 'expense',
            title: isEs ? 'Gasto total' : 'Total spent',
            icon: Receipt,
            tone: 'coral',
            getter: (m) => m.totalExpense,
            sub: (m) => `${m.spendUsedPct}%`,
          },
        ].map((card, idx) => {
          const Icon = card.icon;
          return (
            <article
              key={card.key}
              className={`glass-card money-kpi-card tone-${card.tone}`}
              style={{ animationDelay: `${idx * 70}ms` }}
            >
              <div className="money-kpi-sheen" aria-hidden="true" />
              <div className="money-kpi-top">
                <span className="money-kpi-label">{card.title}</span>
                <span className={`money-kpi-icon-badge tone-${card.tone}`}>
                  <Icon size={17} />
                </span>
              </div>
              <div className="money-kpi-currencies">
                {CURRENCIES.map((cur) => {
                  const m = summaries[cur];
                  const isFocused = focusCurrency === cur;
                  return (
                    <button
                      key={cur}
                      type="button"
                      className={`money-kpi-row ${isFocused ? 'is-focused' : ''}`}
                      onClick={() => {
                        setFocusCurrency(cur);
                        setCurrency(cur);
                      }}
                    >
                      <span className="money-cur-pill" style={{ background: CURRENCY_META[cur].softBg, color: CURRENCY_META[cur].tint }}>
                        {CURRENCY_META[cur].flag} {CURRENCY_META[cur].short}
                      </span>
                      <strong className="money-kpi-val">
                        <AnimatedCurrencyValue value={card.getter(m)} currency={cur} />
                      </strong>
                      <span className="money-kpi-subbadge">{card.sub(m)}</span>
                    </button>
                  );
                })}
              </div>
            </article>
          );
        })}
      </div>

      {/* Interactive Budget Sliders (% + Exact Amount side-by-side) & Liquid SVG Gauges */}
      <section className="glass-card money-budget-panel">
        <div className="money-budget-head">
          <div>
            <h2 className="card-title" style={{ marginBottom: 4 }}>
              {isEs ? 'Presupuesto de Ahorro y Gasto' : 'Savings & Spending Budget'}
            </h2>
            <p className="themes-helper-text">
              {isEs
                ? 'Ajusta el porcentaje con el slider o escribe el monto exacto por moneda.'
                : 'Drag the percentage slider or type an exact amount for each currency.'}
            </p>
          </div>
          <div className="money-currency-tabs" role="tablist" aria-label="Moneda del presupuesto">
            {CURRENCIES.map((cur) => (
              <button
                key={cur}
                type="button"
                role="tab"
                aria-selected={focusCurrency === cur}
                className={`money-cur-tab ${focusCurrency === cur ? 'active' : ''}`}
                onClick={() => {
                  setFocusCurrency(cur);
                  setCurrency(cur);
                }}
              >
                <span>{CURRENCY_META[cur].flag}</span>
                <span>{cur}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Animated Liquid Dual Split Slider */}
        <div className="money-split-slider-wrap">
          <div className="money-split-labels">
            <span className="split-label-save">
              <PiggyBank size={15} />
              {isEs ? 'Ahorro' : 'Savings'}: <strong>{activeSummary.savingsPct}%</strong> ·{' '}
              <em>{formatCurrency(activeSummary.savingsBudget, focusCurrency)}</em>
            </span>
            <span className="split-label-spend">
              <Wallet size={15} />
              {isEs ? 'Para gastar' : 'To spend'}: <strong>{activeSummary.spendPct}%</strong> ·{' '}
              <em>{formatCurrency(activeSummary.spendBudget, focusCurrency)}</em>
            </span>
          </div>

          <div className="money-split-bar-track">
            <div
              className="money-split-fill-save"
              style={{ width: `${activeSummary.savingsPct}%` }}
            />
            <div
              className="money-split-fill-spend"
              style={{ width: `${100 - activeSummary.savingsPct}%` }}
            />
            <input
              type="range"
              min="0"
              max="100"
              step="1"
              value={activeSummary.savingsPct}
              onChange={(e) => handleSavingsPctSlider(e.target.value)}
              className="money-split-range-input"
              aria-label={isEs ? 'Porcentaje de ahorro vs gasto' : 'Savings vs spend percentage'}
            />
          </div>

          {/* Exact Amount + Percentage Inputs Side-by-Side */}
          <div className="money-exact-inputs-grid">
            <div className="money-exact-box">
              <label htmlFor="budget-savings-amt">
                {isEs ? `Monto ahorro (${focusCurrency})` : `Savings amount (${focusCurrency})`}
              </label>
              <div className="money-exact-row">
                <input
                  id="budget-savings-amt"
                  type="number"
                  min="0"
                  step={focusCurrency === 'COP' ? '1000' : '1'}
                  className="pill-input"
                  value={Number(activeSummary.savingsBudget.toFixed(focusCurrency === 'COP' ? 0 : 2))}
                  onChange={(e) => handleSavingsAmountChange(e.target.value)}
                />
                <span className="money-pct-chip save">{activeSummary.savingsPct}%</span>
              </div>
            </div>

            <div className="money-exact-box">
              <label htmlFor="budget-spend-amt">
                {isEs ? `Presupuesto gasto (${focusCurrency})` : `Spend budget (${focusCurrency})`}
              </label>
              <div className="money-exact-row">
                <input
                  id="budget-spend-amt"
                  type="number"
                  min="0"
                  step={focusCurrency === 'COP' ? '1000' : '1'}
                  className="pill-input"
                  value={Number(activeSummary.spendBudget.toFixed(focusCurrency === 'COP' ? 0 : 2))}
                  onChange={(e) => handleSpendAmountChange(e.target.value)}
                />
                <span className="money-pct-chip spend">{activeSummary.spendPct}%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Animated SVG Liquid Wave & Radial Donut Gauges */}
        <div className="money-gauges-grid">
          <LiquidGaugeCard
            title={isEs ? `Ahorro actual (${focusCurrency})` : `Current savings (${focusCurrency})`}
            pct={activeSummary.savingsAchievedPct}
            amountText={formatCurrency(activeSummary.actualSaved, focusCurrency)}
            subText={
              isEs
                ? `Meta: ${formatCurrency(activeSummary.savingsBudget, focusCurrency)}`
                : `Goal: ${formatCurrency(activeSummary.savingsBudget, focusCurrency)}`
            }
            accentColor="#2E9E6E"
            softColor="rgba(46, 158, 110, 0.1)"
          />
          <LiquidGaugeCard
            title={isEs ? `Gasto del presupuesto (${focusCurrency})` : `Budget spent (${focusCurrency})`}
            pct={activeSummary.spendUsedPct}
            amountText={formatCurrency(activeSummary.totalExpense, focusCurrency)}
            subText={
              activeSummary.remainingSpend >= 0
                ? isEs
                  ? `Disponible: ${formatCurrency(activeSummary.remainingSpend, focusCurrency)}`
                  : `Available: ${formatCurrency(activeSummary.remainingSpend, focusCurrency)}`
                : isEs
                  ? `Excedido en ${formatCurrency(Math.abs(activeSummary.remainingSpend), focusCurrency)}`
                  : `Over by ${formatCurrency(Math.abs(activeSummary.remainingSpend), focusCurrency)}`
            }
            accentColor={activeSummary.spendUsedPct >= 80 ? '#E59A3C' : '#5278D1'}
            softColor={
              activeSummary.spendUsedPct > 100
                ? 'rgba(214, 69, 93, 0.12)'
                : 'rgba(82, 120, 209, 0.1)'
            }
            alert={activeSummary.spendUsedPct > 100}
          />
        </div>
      </section>

      {/* Financial Calendar + Selected Day Notebook Split */}
      <div className="money-calendar-split">
        {/* Left: Color-coded Financial Calendar */}
        <section className="glass-card money-calendar-card">
          <div className="money-cal-header">
            <h2 className="card-title" style={{ marginBottom: 0 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <CalendarIcon size={17} color="var(--accent)" />
                {t.months[viewMonth]} {viewYear}
              </span>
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

          <div className="money-cal-grid">
            {calendarCells.map((cell, idx) => {
              if (!cell) return <span key={`empty-${idx}`} className="money-cal-empty" />;
              const act = dayActivityMap[cell.key];
              const isSelected = cell.key === selectedDate;
              const isToday = cell.key === effectiveToday;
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
                  className={`money-cal-day ${statusClass} ${isSelected ? 'selected' : ''} ${isToday ? 'is-today' : ''}`}
                  onClick={() => setSelectedDate(cell.key)}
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
              {isEs ? 'Ingreso registrado' : 'Income logged'}
            </span>
            <span>
              <i className="legend-swatch expense" />
              {isEs ? 'Gasto registrado' : 'Expense logged'}
            </span>
            <span>
              <i className="legend-swatch both" />
              {isEs ? 'Ingreso y gasto' : 'Both'}
            </span>
          </div>
        </section>

        {/* Right: Daily Expense Notes & Income Form for Selected Day */}
        <section className="glass-card money-daily-notebook">
          <div className="money-daily-head">
            <div>
              <span className="money-daily-pill">
                <StickyNote size={13} />
                {isViewingToday
                  ? isEs
                    ? 'Libreta de hoy (se reinicia cada día)'
                    : "Today's notepad (fresh every day)"
                  : isEs
                    ? 'Registro guardado del día'
                    : 'Saved record for day'}
              </span>
              <h2 className="money-daily-date">{formattedSelectedDate}</h2>
            </div>
          </div>

          {/* Entry Mode Switcher: Daily Expense Note vs Day Income */}
          <div className="money-entry-tabs" role="tablist">
            <button
              type="button"
              id="tab-money-expense"
              role="tab"
              aria-selected={entryMode === 'expense'}
              className={`money-entry-tab expense ${entryMode === 'expense' ? 'active' : ''}`}
              onClick={() => {
                setEntryMode('expense');
                setCategory(expenseCategories[0]);
              }}
            >
              <ArrowDownCircle size={15} />
              {isEs ? 'Anotar gasto del día' : 'Add daily expense'}
            </button>
            <button
              type="button"
              id="tab-money-income"
              role="tab"
              aria-selected={entryMode === 'income'}
              className={`money-entry-tab income ${entryMode === 'income' ? 'active' : ''}`}
              onClick={() => {
                setEntryMode('income');
                setCategory(incomeCategories[0]);
              }}
            >
              <ArrowUpCircle size={15} />
              {isEs ? 'Registrar ingreso' : 'Log income'}
            </button>
          </div>

          <form className="money-entry-form" onSubmit={handleSubmitEntry}>
            <div className="money-form-row">
              <input
                type="text"
                id="input-money-desc"
                className="pill-input"
                placeholder={
                  entryMode === 'income'
                    ? isEs
                      ? 'Ej. Quincena, pago de cliente, venta...'
                      : 'e.g. Salary, freelance, sale...'
                    : isEs
                      ? 'Ej. Gasté en café, almuerzo, pasaje...'
                      : 'e.g. Coffee, lunch, transport...'
                }
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
              />
            </div>

            <div className="money-form-row three-col">
              <input
                type="number"
                id="input-money-amount"
                step="0.01"
                min="0"
                className="pill-input"
                placeholder={s.amountPlaceholder}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />

              <select
                id="select-money-currency"
                className="pill-select"
                value={currency}
                onChange={(e) => {
                  setCurrency(e.target.value);
                  setFocusCurrency(e.target.value);
                }}
                aria-label={isEs ? 'Moneda' : 'Currency'}
              >
                {CURRENCIES.map((cur) => (
                  <option key={cur} value={cur}>
                    {CURRENCY_META[cur].flag} {CURRENCY_META[cur].label[state.lang]}
                  </option>
                ))}
              </select>

              <select
                className="pill-select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                aria-label={isEs ? 'Categoría' : 'Category'}
              >
                {(entryMode === 'income' ? incomeCategories : expenseCategories).map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="money-form-row with-btn">
              <input
                type="text"
                className="pill-input"
                placeholder={
                  isEs ? 'Nota opcional (ej. pagado por Pago Móvil / efectivo)...' : 'Optional note...'
                }
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
              <button
                type="submit"
                id="btn-money-submit"
                className={`btn-primary money-submit-btn ${entryMode}`}
              >
                <Plus size={16} />
                {entryMode === 'income'
                  ? isEs
                    ? 'Guardar ingreso'
                    : 'Save income'
                  : isEs
                    ? 'Anotar gasto'
                    : 'Add expense'}
              </button>
            </div>
          </form>

          {/* Daily Subtotals Strip */}
          {Object.keys(selectedDayTotals).length > 0 && (
            <div className="money-day-subtotals">
              {Object.entries(selectedDayTotals).map(([cur, tot]) => (
                <div key={cur} className="money-day-subchip">
                  <strong>
                    {CURRENCY_META[cur].flag} {cur}
                  </strong>
                  {tot.inc > 0 && <span className="pos">+{formatCurrency(tot.inc, cur)}</span>}
                  {tot.exp > 0 && <span className="neg">-{formatCurrency(tot.exp, cur)}</span>}
                </div>
              ))}
            </div>
          )}

          {/* Ruled Notebook List of Selected Day's Notes */}
          <div className="money-notebook-paper">
            {selectedDayTransactions.length === 0 ? (
              <div className="money-notebook-empty">
                <img src={SPRITES.curious} alt="Snoopy libreta" />
                <div>
                  <strong>
                    {isEs ? 'Sin movimientos anotados este día' : 'No entries logged for this day'}
                  </strong>
                  <span>
                    {isEs
                      ? 'Anota arriba tus gastos o ingresos de esta fecha. Todo se guarda en tu historial y actualiza tus presupuestos.'
                      : 'Add your expenses or income above. Everything saves to your history and updates your budgets.'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="money-notes-list">
                {selectedDayTransactions.map((tr) => {
                  const cur = normalizeCurrency(tr.currency);
                  return (
                    <div key={tr.id} className={`money-note-item ${tr.type}`}>
                      <span className="money-note-bullet">
                        {tr.type === 'income' ? (
                          <ArrowUpCircle size={18} color="#2B8A5B" />
                        ) : (
                          <ArrowDownCircle size={18} color="#C43A4D" />
                        )}
                      </span>
                      <div className="money-note-body">
                        <div className="money-note-top">
                          <strong>{tr.desc}</strong>
                          <span
                            className="money-cur-pill compact"
                            style={{ background: CURRENCY_META[cur].softBg, color: CURRENCY_META[cur].tint }}
                          >
                            {cur}
                          </span>
                          <span className="pill-tag">{tr.category}</span>
                        </div>
                        {tr.note && <p className="money-note-extra">{tr.note}</p>}
                      </div>
                      <strong className={`money-note-amount ${tr.type}`}>
                        {tr.type === 'income' ? '+' : '-'}
                        {formatCurrency(tr.amount, cur)}
                      </strong>
                      <button
                        type="button"
                        className="delete-btn"
                        onClick={() => onDeleteTransaction(tr.id)}
                        aria-label="Eliminar registro"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Filterable Full History */}
      <section className="glass-card">
        <div className="money-history-head">
          <h2 className="card-title" style={{ marginBottom: 0 }}>
            {isEs ? 'Historial de movimientos' : 'Transaction history'}
          </h2>
          <div className="money-history-filters">
            <select
              className="pill-select"
              value={histCurrency}
              onChange={(e) => setHistCurrency(e.target.value)}
              aria-label="Filtrar moneda"
            >
              <option value="ALL">{isEs ? 'Todas las monedas' : 'All currencies'}</option>
              {CURRENCIES.map((cur) => (
                <option key={cur} value={cur}>
                  {CURRENCY_META[cur].flag} {cur}
                </option>
              ))}
            </select>
            <select
              className="pill-select"
              value={histType}
              onChange={(e) => setHistType(e.target.value)}
              aria-label="Filtrar tipo"
            >
              <option value="ALL">{isEs ? 'Ingresos y gastos' : 'Income & expenses'}</option>
              <option value="income">{isEs ? 'Solo ingresos' : 'Income only'}</option>
              <option value="expense">{isEs ? 'Solo gastos' : 'Expenses only'}</option>
            </select>
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <p className="themes-helper-text" style={{ marginTop: 10 }}>
            {isEs ? 'No hay movimientos para este filtro todavía.' : 'No transactions match this filter yet.'}
          </p>
        ) : (
          <div className="task-list" style={{ marginTop: 12 }}>
            {filteredHistory.slice(0, 40).map((tr) => {
              const cur = normalizeCurrency(tr.currency);
              return (
                <div key={tr.id} className="task-row money-history-row">
                  {tr.type === 'income' ? (
                    <ArrowUpCircle size={18} color="#2B8A5B" />
                  ) : (
                    <ArrowDownCircle size={18} color="#C43A4D" />
                  )}
                  <span
                    className="money-cur-pill compact"
                    style={{ background: CURRENCY_META[cur].softBg, color: CURRENCY_META[cur].tint }}
                  >
                    {cur}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <strong style={{ display: 'block', fontSize: '0.91rem' }}>{tr.desc}</strong>
                    <span style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                      {tr.date} · {tr.category}
                      {tr.note ? ` · ${tr.note}` : ''}
                    </span>
                  </div>
                  <strong className={`money-note-amount ${tr.type}`}>
                    {tr.type === 'income' ? '+' : '-'}
                    {formatCurrency(tr.amount, cur)}
                  </strong>
                  <button
                    type="button"
                    className="delete-btn"
                    onClick={() => onDeleteTransaction(tr.id)}
                    aria-label="Eliminar movimiento"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Bottom Spreadsheet Download Card (Excel .xlsx compatible with Google Sheets + CSV) */}
      <section className="glass-card money-export-card">
        <div className="money-export-info">
          <img src={SPRITES.letters} alt="Snoopy reporte" className="money-export-sprite" />
          <div>
            <h2>{isEs ? 'Descargar hoja de cálculo' : 'Download spreadsheet'}</h2>
            <p>
              {isEs
                ? 'Exporta tus registros ordenados en 4 pestañas (Resumen, Ingresos, Gastos y Ahorros/Presupuesto) por moneda USD, COP y Bs. Compatible con Excel y Google Sheets.'
                : 'Export organized sheets (Summary, Income, Expenses, Savings & Budget) by USD, COP & VES. Ready for Excel and Google Sheets.'}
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
            onClick={() => downloadMoneyCsv({ transactions: state.transactions, lang: state.lang })}
          >
            <FileText size={16} />
            <span>CSV</span>
          </button>
        </div>
      </section>
    </div>
  );
}
