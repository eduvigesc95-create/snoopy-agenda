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
  Wallet,
  Calculator,
  Receipt,
} from 'lucide-react';
import {
  CURRENCIES,
  parseDateKey,
  shiftDateKey,
} from '../../store/useAgendaStore';
import {
  CURRENCY_META,
  PDF_EXPENSE_CATEGORY_ITEMS,
  getCategoryEmoji,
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

/* ===================== MAIN MONEY VIEW ===================== */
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
  const dailySectionRef = useRef(null);

  const activePeriod = useMemo(() => {
    if (state.moneyPeriod?.startDate && state.moneyPeriod?.endDate) {
      return state.moneyPeriod;
    }
    return {
      startDate: effectiveToday,
      endDate: shiftDateKey(effectiveToday, 30),
      accounts: {
        COP: { initialBalance: 0, initialDate: '', savings: 0, spendBudget: 0 },
        USD: { initialBalance: 0, initialDate: '', savings: 0, spendBudget: 0 },
        VES: { initialBalance: 0, initialDate: '', savings: 0, spendBudget: 0 },
      },
    };
  }, [state.moneyPeriod, effectiveToday]);

  // Pure automatic daily rollover: whenever real `effectiveToday` advances to a new day,
  // selectedDate and calendar month automatically reset to the new day (keeping previous days stored).
  const [pickedDayState, setPickedDayState] = useState(() => ({
    date: null,
    anchorToday: effectiveToday,
  }));
  const selectedDate =
    pickedDayState.anchorToday === effectiveToday && pickedDayState.date
      ? pickedDayState.date
      : effectiveToday;

  const todayDt = parseDateKey(effectiveToday);
  const [calMonthState, setCalMonthState] = useState(() => ({
    year: todayDt.getFullYear(),
    month: todayDt.getMonth(),
    anchorToday: effectiveToday,
  }));
  const viewYear =
    calMonthState.anchorToday === effectiveToday ? calMonthState.year : todayDt.getFullYear();
  const viewMonth =
    calMonthState.anchorToday === effectiveToday ? calMonthState.month : todayDt.getMonth();

  // Reset/New Period form drawer
  const [showNewPeriodForm, setShowNewPeriodForm] = useState(false);
  const [newStart, setNewStart] = useState(() => effectiveToday);
  const [newEnd, setNewEnd] = useState(() => shiftDateKey(effectiveToday, 30));
  const [clearOldInRange, setClearOldInRange] = useState(false);

  // Movement registration form (100% visual, no dropdowns)
  const [entryType, setEntryType] = useState('expense'); // 'expense' | 'income' | 'savings_add' | 'savings_withdraw'
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('COP');
  const [categoryId, setCategoryId] = useState(PDF_EXPENSE_CATEGORY_ITEMS[0].id);
  const [note, setNote] = useState('');

  // Toggle between selected day (default clean daily view) vs full period history
  const [showAllPeriodMovements, setShowAllPeriodMovements] = useState(false);

  // Canvas burst & Excel download feedback
  const [burstSignal, setBurstSignal] = useState({ id: 0, type: 'income' });
  const [exportStatus, setExportStatus] = useState('idle');

  const periodData = useMemo(
    () => computePeriodControlData(state.transactions, activePeriod),
    [state.transactions, activePeriod]
  );

  const periodLabel = useMemo(
    () => formatPeriodLabel(activePeriod, t.months, state.lang),
    [activePeriod, t.months, state.lang]
  );

  // Day colors map for Calendar — automatically marks BOTH transactions AND each currency's Initial Balance date!
  const dayActivityMap = useMemo(() => {
    const map = {};
    const ensure = (dKey) => {
      if (!map[dKey]) {
        map[dKey] = { hasIncome: false, hasExpense: false, count: 0, initialBalances: [] };
      }
      return map[dKey];
    };

    CURRENCIES.forEach((cur) => {
      const acc = periodData.accounts[cur];
      if (acc.baseInitialBalance > 0 && acc.initialDate) {
        const entry = ensure(acc.initialDate);
        entry.hasIncome = true;
        entry.initialBalances.push({ currency: cur, amount: acc.baseInitialBalance });
      }
    });

    (state.transactions || []).forEach((tr) => {
      if (!tr.date) return;
      const entry = ensure(tr.date);
      if (tr.type === 'expense') {
        entry.hasExpense = true;
      } else {
        entry.hasIncome = true;
      }
      entry.count += 1;
    });
    return map;
  }, [state.transactions, periodData.accounts]);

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

  // Daily table movements: ONLY selected day by default (auto-resets blank each new day), or full period on request
  const dailyTableMovements = useMemo(() => {
    if (showAllPeriodMovements) {
      return [...periodData.periodTx].sort((a, b) =>
        String(b.date || '').localeCompare(String(a.date || ''))
      );
    }
    return (state.transactions || []).filter((tr) => tr.date === selectedDate);
  }, [state.transactions, periodData.periodTx, selectedDate, showAllPeriodMovements]);

  // Live totals spent on the selected day (per currency)
  const selectedDayExpenseTotals = useMemo(() => {
    const totals = { COP: 0, USD: 0, VES: 0 };
    (state.transactions || [])
      .filter((tr) => tr.date === selectedDate && tr.type === 'expense')
      .forEach((tr) => {
        const cur = normalizeCurrency(tr.currency);
        totals[cur] += Number(tr.amount) || 0;
      });
    return totals;
  }, [state.transactions, selectedDate]);

  // Initial balances registered specifically on the selected date
  const selectedDayInitialBalances = useMemo(
    () =>
      CURRENCIES.map((cur) => periodData.accounts[cur]).filter(
        (acc) => acc.baseInitialBalance > 0 && acc.initialDate === selectedDate
      ),
    [periodData.accounts, selectedDate]
  );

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
    setCalMonthState({ year: nextYear, month: nextMonth, anchorToday: effectiveToday });
  };

  const handleSelectDate = (targetKey, scrollToDaily = false) => {
    const dt = parseDateKey(targetKey);
    setPickedDayState({ date: targetKey, anchorToday: effectiveToday });
    setCalMonthState({
      year: dt.getFullYear(),
      month: dt.getMonth(),
      anchorToday: effectiveToday,
    });
    setShowAllPeriodMovements(false);
    if (scrollToDaily && dailySectionRef.current) {
      dailySectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleJumpToday = () => {
    handleSelectDate(effectiveToday, false);
  };

  // Update Initial Balance for a currency -> auto-fills date (marking calendar) & recalculates Para Gastar = Saldo Inicial - Ahorro
  const handleUpdateInitialBalance = (cur, rawVal) => {
    const val = Math.max(0, parseFloat(rawVal) || 0);
    const acc = periodData.accounts[cur];
    const nextDate = val > 0 ? acc.initialDate || effectiveToday : acc.initialDate;
    const nextSavings = Math.min(val, acc.baseSavings);
    onUpdateMoneyPeriod({
      accounts: {
        [cur]: {
          initialBalance: val,
          initialDate: nextDate,
          savings: nextSavings,
          spendBudget: Math.max(0, Number((val - nextSavings).toFixed(cur === 'COP' ? 0 : 2))),
        },
      },
    });
  };

  // Update the date on which Initial Balance was entered -> automatically marks that date on the calendar!
  const handleUpdateInitialDate = (cur, nextDate) => {
    onUpdateMoneyPeriod({
      accounts: {
        [cur]: {
          initialDate: nextDate || '',
        },
      },
    });
    if (nextDate) {
      const dt = parseDateKey(nextDate);
      setCalMonthState({
        year: dt.getFullYear(),
        month: dt.getMonth(),
        anchorToday: effectiveToday,
      });
    }
  };

  // Update Savings amount -> clamped <= initialBalance; Para Gastar automatically updates to (initialBalance - savings)
  const handleUpdateSavings = (cur, rawVal) => {
    const acc = periodData.accounts[cur];
    const maxInit = acc.baseInitialBalance;
    const requested = Math.max(0, parseFloat(rawVal) || 0);
    const clampedSavings = Math.min(maxInit, requested);
    const nextSpend = Math.max(0, Number((maxInit - clampedSavings).toFixed(cur === 'COP' ? 0 : 2)));
    onUpdateMoneyPeriod({
      accounts: {
        [cur]: {
          initialBalance: maxInit,
          savings: clampedSavings,
          spendBudget: nextSpend,
        },
      },
    });
  };

  const handleSplitPctAdjust = (cur, nextSavingsPct) => {
    const acc = periodData.accounts[cur];
    const totalInit = acc.baseInitialBalance;
    if (totalInit <= 0) return;
    const pct = Math.max(0, Math.min(100, Number(nextSavingsPct) || 0));
    const nextSav = Number(((totalInit * pct) / 100).toFixed(cur === 'COP' ? 0 : 2));
    const nextSpend = Math.max(0, Number((totalInit - nextSav).toFixed(cur === 'COP' ? 0 : 2)));
    onUpdateMoneyPeriod({
      accounts: {
        [cur]: {
          initialBalance: totalInit,
          savings: nextSav,
          spendBudget: nextSpend,
        },
      },
    });
  };

  const handleApplyNewPeriod = (e) => {
    e.preventDefault();
    const sDate = newStart || effectiveToday;
    const eDate = newEnd && newEnd >= sDate ? newEnd : sDate;
    onResetMoneyPeriod(sDate, eDate, clearOldInRange);
    handleSelectDate(sDate, false);
    setShowNewPeriodForm(false);
    setBurstSignal({ id: Date.now(), type: 'income' });
  };

  const handleSubmitMovement = (e) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!desc.trim() || Number.isNaN(num) || num <= 0) return;

    const chosenCatItem =
      PDF_EXPENSE_CATEGORY_ITEMS.find((c) => c.id === categoryId) || PDF_EXPENSE_CATEGORY_ITEMS[0];
    const assignedCategory =
      entryType === 'expense'
        ? chosenCatItem.label[state.lang]
        : entryType === 'income'
          ? isEs
            ? 'Ingreso extra'
            : 'Extra income'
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
  const isViewingToday = selectedDate === effectiveToday;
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
            <h1>{isEs ? 'Dinero y Gastos Diarios' : 'Money & Daily Expenses'}</h1>
            <p>
              {isEs
                ? 'Registra tus compras diarias al instante, revisa tu tabla del día sin bajar y controla tus 3 divisas por separado.'
                : 'Log daily expenses instantly, view today’s table right here, and track all 3 currencies separately.'}
            </p>
          </div>
          <img src={SPRITES.soda} alt="Snoopy finanzas" className="page-header-sprite money-hero-snoopy" />
        </div>
      </div>

      {/* =====================================================================
          BLOQUE 1 (ARRIBA): REGISTRO DE GASTO DIARIO + TABLA DEL DÍA AHÍ MISMO
         ===================================================================== */}
      <section ref={dailySectionRef} className="glass-card money-daily-hub-card">
        <div className="money-register-head">
          <div>
            <div className="money-day-title-row">
              <h2 className="card-title" style={{ marginBottom: 0 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <Receipt size={18} color="var(--accent)" />
                  {isViewingToday
                    ? isEs
                      ? `Gastos de hoy · ${formattedSelectedDate}`
                      : `Today's expenses · ${formattedSelectedDate}`
                    : isEs
                      ? `Movimientos del ${formattedSelectedDate}`
                      : `Movements for ${formattedSelectedDate}`}
                </span>
              </h2>
              {!isViewingToday && (
                <button type="button" className="btn-soft money-back-today-btn" onClick={handleJumpToday}>
                  {isEs ? 'Volver a hoy' : 'Back to today'}
                </button>
              )}
            </div>
            <p className="themes-helper-text" style={{ marginTop: 4 }}>
              {isEs
                ? 'Cada nuevo día esta tabla arranca en blanco automáticamente y guarda lo del día anterior en el calendario y resumen.'
                : 'Each new day this table automatically starts fresh while saving previous days in your calendar & summary.'}
            </p>
          </div>
          {!selectedInPeriod && (
            <span className="money-out-period-pill">
              {isEs ? 'Día fuera del periodo actual' : 'Outside active period'}
            </span>
          )}
        </div>

        {/* Movement Type Visual Tabs */}
        <div className="money-entry-tabs four-tabs" role="tablist">
          {[
            { id: 'expense', label: isEs ? 'Gasto diario' : 'Daily expense', icon: ArrowDownCircle, cls: 'expense' },
            { id: 'income', label: isEs ? 'Ingreso extra' : 'Extra income', icon: ArrowUpCircle, cls: 'income' },
            { id: 'savings_add', label: isEs ? 'Aportar ahorro' : 'Add savings', icon: PiggyBank, cls: 'savings' },
            { id: 'savings_withdraw', label: isEs ? 'Retiro ahorro' : 'Withdraw savings', icon: ShieldCheck, cls: 'withdraw' },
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

        {/* Visual Currency Selector Cards (NO dropdown!) */}
        <div className="money-visual-field">
          <span className="money-visual-label">
            {isEs ? '1. Elige la divisa' : '1. Choose currency'}
          </span>
          <div className="money-visual-currency-grid" role="radiogroup" aria-label={isEs ? 'Divisa' : 'Currency'}>
            {CURRENCIES.map((cur) => {
              const meta = CURRENCY_META[cur];
              const acc = periodData.accounts[cur];
              const isSelected = currency === cur;
              return (
                <button
                  key={cur}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  className={`money-cur-choice-btn ${isSelected ? 'active' : ''}`}
                  style={
                    isSelected
                      ? { borderColor: meta.tint, background: meta.softBg }
                      : undefined
                  }
                  onClick={() => setCurrency(cur)}
                >
                  <div className="money-cur-choice-top">
                    <span className="money-cur-choice-flag">{meta.flag}</span>
                    <strong>{meta.short}</strong>
                  </div>
                  <span className={`money-cur-choice-avail ${acc.spendRemaining < 0 ? 'is-danger' : ''}`}>
                    {isEs ? 'Disponible:' : 'Left:'} {formatCurrency(acc.spendRemaining, cur)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Daily Expense Form Inputs */}
        <form className="money-entry-form" onSubmit={handleSubmitMovement}>
          <div className="money-daily-input-row">
            <input
              type="text"
              id="input-money-desc"
              className="pill-input"
              placeholder={
                entryType === 'expense'
                  ? isEs
                    ? '¿En qué gastaste? (ej. Almuerzo, Mercado, Pasaje...)'
                    : 'What did you buy? (e.g. Lunch, Groceries, Bus...)'
                  : entryType === 'income'
                    ? isEs
                      ? 'Concepto del ingreso (ej. Pago extra, venta...)'
                      : 'Income concept (e.g. Extra payment, sale...)'
                    : isEs
                      ? 'Concepto del movimiento de ahorro...'
                      : 'Savings movement concept...'
              }
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
            />

            <input
              type="number"
              id="input-money-amount"
              step={currency === 'COP' ? '100' : '0.01'}
              min="0"
              className="pill-input money-amount-input"
              placeholder={isEs ? `Monto (${CURRENCY_META[currency].short})` : `Amount (${CURRENCY_META[currency].short})`}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />

            <button
              type="submit"
              id="btn-money-submit"
              className={`btn-primary money-submit-btn ${entryType === 'expense' || entryType === 'savings_withdraw' ? 'expense' : 'income'}`}
            >
              <Plus size={16} />
              {isEs ? 'Agregar' : 'Add'}
            </button>
          </div>

          {/* Visual Category Grid (NO dropdown!) — shown directly below for Expenses */}
          {entryType === 'expense' && (
            <div className="money-visual-field">
              <span className="money-visual-label">
                {isEs ? '2. Elige la categoría (toca directamente)' : '2. Choose category (tap directly)'}
              </span>
              <div className="money-category-visual-grid" role="radiogroup" aria-label={isEs ? 'Categoría' : 'Category'}>
                {PDF_EXPENSE_CATEGORY_ITEMS.map((item) => {
                  const active = categoryId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      className={`money-cat-chip-btn ${active ? 'active' : ''}`}
                      onClick={() => setCategoryId(item.id)}
                    >
                      <span className="money-cat-emoji" aria-hidden="true">
                        {item.emoji}
                      </span>
                      <span>{item.label[state.lang]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <input
            type="text"
            className="pill-input money-note-input"
            placeholder={isEs ? 'Nota rápida (opcional)...' : 'Quick note (optional)...'}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </form>

        {/* INLINE DAILY TABLE RIGHT HERE (sin deslizar!) */}
        <div className="money-inline-table-wrap">
          <div className="money-inline-table-head">
            <div>
              <h3 className="money-inline-table-title">
                {showAllPeriodMovements
                  ? isEs
                    ? `Historial completo del periodo (${periodLabel})`
                    : `Full period history (${periodLabel})`
                  : isEs
                    ? `Tabla de gastos del día (${selectedDate})`
                    : `Daily expenses table (${selectedDate})`}
              </h3>
              <div className="money-day-totals-strip">
                {CURRENCIES.map((cur) => {
                  const meta = CURRENCY_META[cur];
                  const val = selectedDayExpenseTotals[cur];
                  return (
                    <span
                      key={cur}
                      className={`money-day-total-pill ${val > 0 ? 'has-val' : ''}`}
                      style={val > 0 ? { background: meta.softBg, color: meta.tint } : undefined}
                    >
                      {meta.flag} {formatCurrency(val, cur)}
                    </span>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              className="btn-soft"
              onClick={() => setShowAllPeriodMovements((v) => !v)}
            >
              <History size={14} />
              {showAllPeriodMovements
                ? isEs
                  ? 'Ver solo este día'
                  : 'This day only'
                : isEs
                  ? 'Ver días anteriores'
                  : 'View previous days'}
            </button>
          </div>

          {!showAllPeriodMovements && selectedDayInitialBalances.length > 0 && (
            <div className="money-day-init-banner">
              <Wallet size={15} />
              <span>
                {isEs ? 'Saldo inicial registrado este día:' : 'Initial balance registered on this day:'}{' '}
                {selectedDayInitialBalances.map((acc, idx) => (
                  <strong key={acc.currency}>
                    {idx > 0 ? ' · ' : ''}
                    {CURRENCY_META[acc.currency].flag} {formatCurrency(acc.baseInitialBalance, acc.currency)}
                  </strong>
                ))}
              </span>
            </div>
          )}

          <div className="pdf-table-scroll">
            <table className="pdf-control-table">
              <thead>
                <tr>
                  {showAllPeriodMovements && <th>{isEs ? 'Día' : 'Day'}</th>}
                  <th>{isEs ? 'Concepto' : 'Concept'}</th>
                  <th>{isEs ? 'Categoría' : 'Category'}</th>
                  <th>{isEs ? 'Divisa' : 'Currency'}</th>
                  <th>{isEs ? 'Monto' : 'Amount'}</th>
                  <th aria-label="Acciones" />
                </tr>
              </thead>
              <tbody>
                {dailyTableMovements.length === 0 ? (
                  <tr>
                    <td colSpan={showAllPeriodMovements ? 6 : 5} className="pdf-empty-row">
                      <div className="pdf-empty-inline">
                        <img src={SPRITES.curious} alt="" style={{ width: 42, height: 42, objectFit: 'contain' }} />
                        <span>
                          {isEs
                            ? 'Lista en blanco para este día. Agrega arriba tu primer gasto o movimiento.'
                            : 'Blank slate for this day. Add your first expense or movement above.'}
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  dailyTableMovements.map((tr) => {
                    const cur = normalizeCurrency(tr.currency);
                    const meta = CURRENCY_META[cur];
                    const badge = movementTypeBadge(tr.type);
                    const isNeg = tr.type === 'expense' || tr.type === 'savings_withdraw';
                    return (
                      <tr key={tr.id} className="pdf-movement-row">
                        {showAllPeriodMovements && <td style={{ whiteSpace: 'nowrap' }}>{tr.date}</td>}
                        <td>
                          <strong>{tr.desc}</strong>
                          {tr.note && <div className="pdf-row-note">{tr.note}</div>}
                        </td>
                        <td>
                          <span className="pill-tag">
                            {tr.type === 'expense' ? `${getCategoryEmoji(tr.category)} ` : ''}
                            {tr.category || (isEs ? 'Otros' : 'Other')}
                          </span>
                        </td>
                        <td>
                          <span className="money-cur-pill compact" style={{ background: meta.softBg, color: meta.tint }}>
                            {meta.flag} {meta.short}
                          </span>
                          <span className={`pdf-type-pill ${badge.cls}`}>{badge.label}</span>
                        </td>
                        <td
                          className={`pdf-col-bold ${isNeg ? 'pdf-col-danger' : 'pdf-col-savings'}`}
                          style={{ whiteSpace: 'nowrap' }}
                        >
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
        </div>
      </section>

      {/* =====================================================================
          BLOQUE 2: CALENDARIO FINANCIERO (AUTO-MARCA SALDOS INICIALES Y GASTOS)
         ===================================================================== */}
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
                ? 'Iniciar un nuevo periodo con fechas nuevas (reinicia saldo inicial, ahorro y presupuesto a 0)'
                : 'Start a fresh period with new dates (resets initial balances & savings to 0)'}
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
            const initTooltip = act?.initialBalances?.length
              ? ` · ${isEs ? 'Saldo inicial' : 'Initial'}: ${act.initialBalances
                  .map((b) => formatCurrency(b.amount, b.currency))
                  .join(', ')}`
              : '';
            return (
              <button
                key={cell.key}
                type="button"
                className={`money-cal-day ${statusClass} ${inPeriod ? 'in-period' : 'out-period'} ${isSelected ? 'selected' : ''} ${isToday ? 'is-today' : ''}`}
                onClick={() => handleSelectDate(cell.key, true)}
                title={`${cell.key}${initTooltip}`}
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
            {isEs ? 'Saldo inicial / ingreso' : 'Initial balance / income'}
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
            {isEs ? `Toca un día para ver su tabla arriba (${selectedDate})` : `Tap a day to view its table above (${selectedDate})`}
          </span>
        </div>
      </section>

      {/* =====================================================================
          BLOQUE 3: SALDO INICIAL + FECHA | AHORRO | PARA GASTAR (AUTO) POR DIVISA
         ===================================================================== */}
      <section className="glass-card">
        <div className="money-setup-head">
          <div>
            <h2 className="card-title" style={{ marginBottom: 4 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <SlidersHorizontal size={17} color="var(--accent)" />
                {isEs
                  ? 'Saldo Inicial, Ahorro y Para Gastar por Divisa'
                  : 'Initial Balance, Savings & Auto Spend Budget per Currency'}
              </span>
            </h2>
            <p className="themes-helper-text">
              {isEs
                ? 'Coloca tu saldo inicial y su fecha (se marca sola en el calendario), define cuánto apartas para ahorro y el excedente queda automáticamente para gastar.'
                : 'Enter your initial balance and date (auto-marked on the calendar), choose your savings amount, and the remainder automatically becomes your spend budget.'}
            </p>
          </div>
        </div>

        <div className="money-init-grid">
          {CURRENCIES.map((cur) => {
            const meta = CURRENCY_META[cur];
            const acc = periodData.accounts[cur];
            const baseInit = acc.baseInitialBalance;
            const baseSavPct = baseInit > 0 ? Math.round((acc.baseSavings / baseInit) * 100) : 0;
            const baseSpendPct = baseInit > 0 ? 100 - baseSavPct : 0;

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

                {/* Recuadro 1: Saldo Inicial + Fecha */}
                <div className="money-tri-box is-initial">
                  <label htmlFor={`init-total-${cur}`}>
                    <Wallet size={13} />
                    {isEs ? 'Saldo inicial' : 'Initial balance'}
                  </label>
                  <input
                    id={`init-total-${cur}`}
                    type="number"
                    min="0"
                    step={cur === 'COP' ? '1000' : '0.01'}
                    className="pill-input"
                    value={baseInit || ''}
                    placeholder="0"
                    onChange={(e) => handleUpdateInitialBalance(cur, e.target.value)}
                  />
                  <div className="money-init-date-row">
                    <label htmlFor={`init-date-${cur}`}>
                      <CalendarIcon size={12} />
                      {isEs ? 'Fecha de ingreso:' : 'Date entered:'}
                    </label>
                    <input
                      id={`init-date-${cur}`}
                      type="date"
                      className="pill-input money-date-compact"
                      value={acc.initialDate || ''}
                      onChange={(e) => handleUpdateInitialDate(cur, e.target.value)}
                    />
                  </div>
                </div>

                {/* Recuadro 2: Cantidad para Ahorro */}
                <div className="money-tri-box is-savings">
                  <label htmlFor={`init-sav-${cur}`}>
                    <PiggyBank size={13} />
                    {isEs ? 'Cantidad para ahorro (protegido)' : 'Savings amount (protected)'}
                  </label>
                  <div className="money-exact-row">
                    <input
                      id={`init-sav-${cur}`}
                      type="number"
                      min="0"
                      max={baseInit || undefined}
                      step={cur === 'COP' ? '1000' : '0.01'}
                      className="pill-input"
                      value={acc.baseSavings || ''}
                      placeholder="0"
                      disabled={baseInit <= 0}
                      onChange={(e) => handleUpdateSavings(cur, e.target.value)}
                    />
                    <span className="money-pct-chip save">{baseSavPct}%</span>
                  </div>
                </div>

                {/* Recuadro 3: Excedente automático Para Gastar (Saldo Inicial - Ahorro) */}
                <div className="money-tri-box is-spend-auto">
                  <div className="money-auto-spend-head">
                    <span className="money-auto-spend-label">
                      <Calculator size={13} />
                      {isEs ? 'Para gastar (automático)' : 'To spend (auto)'}
                    </span>
                    <span className="money-pct-chip spend">{baseSpendPct}%</span>
                  </div>
                  <strong className="money-auto-spend-value">
                    <AnimatedCurrencyValue value={acc.baseSpendBudget} currency={cur} />
                  </strong>
                  <span className="money-auto-spend-formula">
                    {isEs ? 'Saldo inicial − Ahorro' : 'Initial balance − Savings'}
                  </span>
                </div>

                {baseInit > 0 && (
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
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* =====================================================================
          BLOQUE 4: TABLAS RESUMEN + MEDIDORES LÍQUIDOS + EXCEL
         ===================================================================== */}

      {/* TABLA 1: Distribución General por Cuenta y Moneda */}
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
                <th>{isEs ? 'Fecha Inicial' : 'Initial Date'}</th>
                <th>{isEs ? 'Saldo Inicial' : 'Initial Balance'}</th>
                <th>{isEs ? 'Ahorros' : 'Savings'}</th>
                <th>{isEs ? 'Para Gastar (Disponible)' : 'Available to Spend'}</th>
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
                    <td style={{ whiteSpace: 'nowrap' }}>{a.initialDate || '—'}</td>
                    <td>
                      <AnimatedCurrencyValue value={a.totalInitial} currency={cur} />
                    </td>
                    <td className="pdf-col-savings">
                      <AnimatedCurrencyValue value={a.currentSavings} currency={cur} />
                    </td>
                    <td className={a.spendRemaining < 0 ? 'pdf-col-danger' : 'pdf-col-available'}>
                      <AnimatedCurrencyValue value={a.spendRemaining} currency={cur} />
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

      {/* TABLA 2: Control de Presupuesto para Gastar + 3 Medidores Líquidos */}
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
                <th>{isEs ? 'Presupuesto Para Gastar' : 'Spend Budget'}</th>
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

      {/* TABLA 3: Resumen de Gastos por Día (Ordenado Cronológicamente) */}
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
                    onClick={() => handleSelectDate(row.date, true)}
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

      {/* Bottom Spreadsheet Download Card (Excel .xlsx with 4 formatted sheets + CSV) */}
      <section className="glass-card money-export-card">
        <div className="money-export-info">
          <img src={SPRITES.letters} alt="Snoopy hoja de cálculo" className="money-export-sprite" />
          <div>
            <h2>{isEs ? 'Descargar hoja de cálculo del periodo' : 'Download period spreadsheet'}</h2>
            <p>
              {isEs
                ? 'Genera un archivo Excel (.xlsx) con las 4 tablas (Distribución General con fechas, Control de Presupuesto, Resumen por Día y Movimientos), listo para Excel o Google Sheets.'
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
