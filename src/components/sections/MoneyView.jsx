import { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  PiggyBank,
  ShieldCheck,
  FileSpreadsheet,
  FileText,
  CheckCircle2,
  Calendar as CalendarIcon,
  RotateCcw,
  History,
  Wallet,
  Receipt,
  PlusCircle,
} from 'lucide-react';
import {
  CURRENCIES,
  formatDateKey,
  parseDateKey,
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
import { SpringButton } from '../ui/AnimateUI';
import { SPRING_SNAPPY, SPRING_TAB } from '../ui/motionTokens';

const DISPLAY_CURRENCY_ORDER = ['USD', 'COP', 'VES'];

function getCalendarMonthBounds(dateKey) {
  const dt = parseDateKey(dateKey);
  const y = dt.getFullYear();
  const m = dt.getMonth();
  return {
    startDate: formatDateKey(new Date(y, m, 1)),
    endDate: formatDateKey(new Date(y, m + 1, 0)),
  };
}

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
    const duration = 480;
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

/* ===================== MAIN MONEY VIEW (SIMPLIFIED BY CURRENCY TABS) ===================== */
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
  const rolledMonthRef = useRef('');

  const activePeriod = useMemo(() => {
    if (state.moneyPeriod?.startDate && state.moneyPeriod?.endDate) {
      return state.moneyPeriod;
    }
    const { startDate, endDate } = getCalendarMonthBounds(effectiveToday);
    return {
      startDate,
      endDate,
      accounts: {
        COP: { initialBalance: 0, initialDate: '', savings: 0, spendBudget: 0 },
        USD: { initialBalance: 0, initialDate: '', savings: 0, spendBudget: 0 },
        VES: { initialBalance: 0, initialDate: '', savings: 0, spendBudget: 0 },
      },
    };
  }, [state.moneyPeriod, effectiveToday]);

  // Automatic monthly reset: when a new calendar month begins past activePeriod.endDate,
  // reset monthly amounts to 0 for the new month while preserving all past expenses in the calendar.
  useEffect(() => {
    if (!state.moneyPeriod?.endDate || !effectiveToday) return;
    const currentMonthKey = effectiveToday.slice(0, 7);
    if (effectiveToday > state.moneyPeriod.endDate && rolledMonthRef.current !== currentMonthKey) {
      rolledMonthRef.current = currentMonthKey;
      const { startDate, endDate } = getCalendarMonthBounds(effectiveToday);
      onResetMoneyPeriod(startDate, endDate, false);
    }
  }, [effectiveToday, state.moneyPeriod?.endDate, onResetMoneyPeriod]);

  // Active currency tab ('USD' | 'COP' | 'VES')
  const [activeCurrency, setActiveCurrency] = useState('USD');

  // Inline "+ Sumar monto" drawer state
  const [showAddFunds, setShowAddFunds] = useState(false);
  const [addFundsDraft, setAddFundsDraft] = useState('');

  // Automatic daily rollover: whenever real `effectiveToday` advances to a new day,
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

  // Monthly reset drawer
  const [showResetMonthForm, setShowResetMonthForm] = useState(false);
  const [newStart, setNewStart] = useState(() => getCalendarMonthBounds(effectiveToday).startDate);
  const [newEnd, setNewEnd] = useState(() => getCalendarMonthBounds(effectiveToday).endDate);
  const [clearOldInRange, setClearOldInRange] = useState(false);

  // Daily expense form (for active currency)
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState(PDF_EXPENSE_CATEGORY_ITEMS[0].id);
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');
  const [showAllPeriodMovements, setShowAllPeriodMovements] = useState(false);

  // Excel download feedback
  const [exportStatus, setExportStatus] = useState('idle');

  const periodData = useMemo(
    () => computePeriodControlData(state.transactions, activePeriod),
    [state.transactions, activePeriod]
  );

  const periodLabel = useMemo(
    () => formatPeriodLabel(activePeriod, t.months, state.lang),
    [activePeriod, t.months, state.lang]
  );

  const activeMeta = CURRENCY_META[activeCurrency];
  const activeAcc = periodData.accounts[activeCurrency];

  // Percentages for the active currency's 3 animated circular gauges
  const totalBase = activeAcc.totalInitial;
  const savingsPctOfTotal = totalBase > 0 ? Math.min(100, Math.round((activeAcc.currentSavings / totalBase) * 100)) : 0;
  const spendBudgetBase = activeAcc.spendBudgetInitial;
  const spendUsedPct = activeAcc.spendUsedPct;
  const spendRemainingPct =
    spendBudgetBase > 0
      ? Math.max(0, Math.min(100, Math.round((Math.max(0, activeAcc.spendRemaining) / spendBudgetBase) * 100)))
      : 0;
  const baseInit = activeAcc.baseInitialBalance;
  const baseSavPct = baseInit > 0 ? Math.round((activeAcc.baseSavings / baseInit) * 100) : 0;
  const baseSpendPct = baseInit > 0 ? 100 - baseSavPct : 0;

  // Calendar activity map across all currencies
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

  // Daily expenses table: selected day by default (auto-resets blank each new day), filtered to active currency
  const dailyTableMovements = useMemo(() => {
    const baseList = showAllPeriodMovements
      ? [...periodData.periodTx].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
      : (state.transactions || []).filter((tr) => tr.date === selectedDate);
    return baseList.filter((tr) => normalizeCurrency(tr.currency) === activeCurrency);
  }, [state.transactions, periodData.periodTx, selectedDate, showAllPeriodMovements, activeCurrency]);

  // Live total spent on selectedDate for active currency
  const selectedDayActiveExpense = useMemo(() => {
    return (state.transactions || [])
      .filter(
        (tr) =>
          tr.date === selectedDate &&
          tr.type === 'expense' &&
          normalizeCurrency(tr.currency) === activeCurrency
      )
      .reduce((sum, tr) => sum + (Number(tr.amount) || 0), 0);
  }, [state.transactions, selectedDate, activeCurrency]);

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

  const handleJumpToday = () => handleSelectDate(effectiveToday, false);

  const handleIncludeSelectedDayInPeriod = () => {
    const nextStart = selectedDate < activePeriod.startDate ? selectedDate : activePeriod.startDate;
    const nextEnd = selectedDate > activePeriod.endDate ? selectedDate : activePeriod.endDate;
    onUpdateMoneyPeriod({ startDate: nextStart, endDate: nextEnd });
  };

  // Directly set total amount for active currency
  const handleUpdateTotalAmount = (rawVal) => {
    const val = Math.max(0, parseFloat(rawVal) || 0);
    const nextDate = val > 0 ? activeAcc.initialDate || effectiveToday : activeAcc.initialDate;
    const nextSavings = Math.min(val, activeAcc.baseSavings);
    onUpdateMoneyPeriod({
      accounts: {
        [activeCurrency]: {
          initialBalance: val,
          initialDate: nextDate,
          savings: nextSavings,
          spendBudget: Math.max(0, Number((val - nextSavings).toFixed(activeCurrency === 'COP' ? 0 : 2))),
        },
      },
    });
  };

  // "+ Sumar monto": add extra incoming money to active currency's total
  const handleAddMoreFunds = (e) => {
    e.preventDefault();
    const extra = parseFloat(addFundsDraft);
    if (Number.isNaN(extra) || extra <= 0) return;
    const nextTotal = Number(
      (activeAcc.baseInitialBalance + extra).toFixed(activeCurrency === 'COP' ? 0 : 2)
    );
    const nextSavings = Math.min(nextTotal, activeAcc.baseSavings);
    onUpdateMoneyPeriod({
      accounts: {
        [activeCurrency]: {
          initialBalance: nextTotal,
          initialDate: effectiveToday,
          savings: nextSavings,
          spendBudget: Math.max(
            0,
            Number((nextTotal - nextSavings).toFixed(activeCurrency === 'COP' ? 0 : 2))
          ),
        },
      },
    });
    setAddFundsDraft('');
    setShowAddFunds(false);
  };

  // Update savings amount for active currency
  const handleUpdateSavings = (rawVal) => {
    const maxInit = activeAcc.baseInitialBalance;
    const requested = Math.max(0, parseFloat(rawVal) || 0);
    const clampedSavings = Math.min(maxInit, requested);
    const nextSpend = Math.max(
      0,
      Number((maxInit - clampedSavings).toFixed(activeCurrency === 'COP' ? 0 : 2))
    );
    onUpdateMoneyPeriod({
      accounts: {
        [activeCurrency]: {
          initialBalance: maxInit,
          savings: clampedSavings,
          spendBudget: nextSpend,
        },
      },
    });
  };

  const handleSplitPctAdjust = (nextSavingsPct) => {
    const totalInit = activeAcc.baseInitialBalance;
    if (totalInit <= 0) return;
    const pct = Math.max(0, Math.min(100, Number(nextSavingsPct) || 0));
    const nextSav = Number(((totalInit * pct) / 100).toFixed(activeCurrency === 'COP' ? 0 : 2));
    const nextSpend = Math.max(
      0,
      Number((totalInit - nextSav).toFixed(activeCurrency === 'COP' ? 0 : 2))
    );
    onUpdateMoneyPeriod({
      accounts: {
        [activeCurrency]: {
          initialBalance: totalInit,
          savings: nextSav,
          spendBudget: nextSpend,
        },
      },
    });
  };

  const handleSubmitExpense = (e) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!desc.trim()) {
      setFormError(
        isEs
          ? 'Escribe en qué gastaste (ej. Almuerzo, Mercado, Pasaje...).'
          : 'Enter what you spent on.'
      );
      return;
    }
    if (Number.isNaN(num) || num <= 0) {
      setFormError(isEs ? 'Ingresa un monto mayor a 0.' : 'Enter an amount greater than 0.');
      return;
    }
    setFormError('');
    const chosenCatItem =
      PDF_EXPENSE_CATEGORY_ITEMS.find((c) => c.id === categoryId) || PDF_EXPENSE_CATEGORY_ITEMS[0];
    onAddTransaction(
      desc,
      num,
      'expense',
      chosenCatItem.label[state.lang],
      selectedDate,
      activeCurrency,
      note
    );
    setDesc('');
    setAmount('');
    setNote('');
  };

  const handleApplyResetMonth = (e) => {
    e.preventDefault();
    const sDate = newStart || getCalendarMonthBounds(effectiveToday).startDate;
    const eDate = newEnd && newEnd >= sDate ? newEnd : sDate;
    onResetMoneyPeriod(sDate, eDate, clearOldInRange);
    handleSelectDate(effectiveToday, false);
    setShowResetMonthForm(false);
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

  return (
    <div className="section-page money-page-animated">
      {/* Clean Page Header */}
      <div className="page-header">
        <div>
          <h1>{isEs ? 'Dinero' : 'Money'}</h1>
          <p>
            {isEs
              ? 'Selecciona una moneda para gestionar su monto total, ahorro, disponible y gastos diarios.'
              : 'Pick a currency tab to manage its total amount, savings, available budget, and daily expenses.'}
          </p>
        </div>
        <img src={SPRITES.soda} alt="Snoopy finanzas" className="page-header-sprite" />
      </div>

      {/* =====================================================================
          1. PESTAÑAS DE MONEDA: USD · PESOS COP · BS VES
         ===================================================================== */}
      <div className="money-currency-switcher" role="tablist" aria-label={isEs ? 'Monedas' : 'Currencies'}>
        {DISPLAY_CURRENCY_ORDER.map((cur) => {
          const meta = CURRENCY_META[cur];
          const acc = periodData.accounts[cur];
          const isActive = activeCurrency === cur;
          return (
            <motion.button
              key={cur}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`money-cur-tab-card ${isActive ? 'active' : ''}`}
              onClick={() => {
                setActiveCurrency(cur);
                setShowAddFunds(false);
                setAddFundsDraft('');
                setFormError('');
              }}
              whileTap={{ scale: 0.97 }}
              transition={SPRING_SNAPPY}
            >
              {isActive && (
                <motion.span
                  layoutId="money-currency-active-pill"
                  className="money-cur-tab-bg"
                  transition={SPRING_TAB}
                />
              )}
              <span className="money-cur-tab-inner">
                <span className="money-cur-tab-top">
                  <span className="money-cur-choice-flag">{meta.flag}</span>
                  <strong>
                    {cur === 'USD'
                      ? 'USD'
                      : cur === 'COP'
                        ? isEs
                          ? 'Pesos COP'
                          : 'COP Pesos'
                        : 'Bs VES'}
                  </strong>
                </span>
                <span className="money-cur-tab-sub">
                  {formatCurrency(acc.spendRemaining, cur)}
                </span>
              </span>
            </motion.button>
          );
        })}
      </div>

      {/* =====================================================================
          2. CONTENIDO DE LA MONEDA ACTIVA (MONTO TOTAL · AHORRO · CÍRCULOS · GASTOS)
         ===================================================================== */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={activeCurrency}
          className="money-tab-panel"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18 }}
        >
          {/* BLOQUE A: INGRESAR MONTO TOTAL (+ SUMAR MONTO) & CUÁNTO DEJAR DE AHORRO */}
          <section className="glass-card money-setup-simple-card">
            <div className="money-simple-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <span className="money-cur-pill" style={{ background: activeMeta.softBg, color: activeMeta.tint }}>
                  {activeMeta.flag} {activeMeta.accountName[state.lang]}
                </span>
                <span className="money-period-badge">
                  <CalendarIcon size={13} />
                  {periodLabel}
                </span>
              </div>
              <SpringButton
                className="btn-soft"
                onClick={() => {
                  const bounds = getCalendarMonthBounds(effectiveToday);
                  setNewStart(bounds.startDate);
                  setNewEnd(bounds.endDate);
                  setShowResetMonthForm((v) => !v);
                }}
              >
                <RotateCcw size={14} />
                {isEs ? 'Reiniciar mes' : 'Reset month'}
              </SpringButton>
            </div>

            <div className="money-two-boxes-grid">
              {/* Recuadro 1: Ingresar / Editar Monto Total + Sumar Monto */}
              <div className="money-tri-box is-initial">
                <div className="money-box-head-row">
                  <label htmlFor={`money-total-${activeCurrency}`}>
                    <Wallet size={14} />
                    {isEs ? `Dinero total (${activeMeta.short})` : `Total amount (${activeMeta.short})`}
                  </label>
                  <SpringButton
                    className="money-add-funds-toggle"
                    onClick={() => setShowAddFunds((v) => !v)}
                  >
                    <PlusCircle size={13} />
                    {isEs ? '+ Sumar monto' : '+ Add funds'}
                  </SpringButton>
                </div>

                <input
                  id={`money-total-${activeCurrency}`}
                  type="number"
                  min="0"
                  step={activeCurrency === 'COP' ? '1000' : '0.01'}
                  className="pill-input money-big-num-input"
                  value={baseInit || ''}
                  placeholder="0"
                  onChange={(e) => handleUpdateTotalAmount(e.target.value)}
                />

                {showAddFunds && (
                  <form className="money-add-funds-row" onSubmit={handleAddMoreFunds}>
                    <input
                      type="number"
                      min="0"
                      step={activeCurrency === 'COP' ? '1000' : '0.01'}
                      className="pill-input"
                      placeholder={isEs ? 'Nuevo monto a sumar...' : 'Amount to add...'}
                      value={addFundsDraft}
                      onChange={(e) => setAddFundsDraft(e.target.value)}
                      autoFocus
                    />
                    <SpringButton type="submit" className="btn-primary">
                      <Plus size={14} />
                      {isEs ? 'Sumar' : 'Add'}
                    </SpringButton>
                  </form>
                )}

                <span className="money-auto-spend-formula">
                  {isEs
                    ? 'Edita el monto total cuando quieras o usa "+ Sumar monto" si entra dinero nuevo.'
                    : 'Edit total directly anytime or tap "+ Add funds" when new income arrives.'}
                </span>
              </div>

              {/* Recuadro 2: Cuánto quieres dejar de ahorro */}
              <div className="money-tri-box is-savings">
                <div className="money-box-head-row">
                  <label htmlFor={`money-savings-${activeCurrency}`}>
                    <PiggyBank size={14} />
                    {isEs ? '¿Cuánto quieres dejar de ahorro?' : 'How much to save?'}
                  </label>
                  <span className="money-pct-chip save">{baseSavPct}%</span>
                </div>

                <input
                  id={`money-savings-${activeCurrency}`}
                  type="number"
                  min="0"
                  max={baseInit || undefined}
                  step={activeCurrency === 'COP' ? '1000' : '0.01'}
                  className="pill-input money-big-num-input"
                  value={activeAcc.baseSavings || ''}
                  placeholder="0"
                  disabled={baseInit <= 0}
                  onChange={(e) => handleUpdateSavings(e.target.value)}
                />

                {baseInit > 0 && (
                  <div className="money-mini-split-wrap" style={{ marginTop: 4 }}>
                    <div className="money-split-bar-track compact">
                      <div className="money-split-fill-save" style={{ width: `${baseSavPct}%` }} />
                      <div className="money-split-fill-spend" style={{ width: `${baseSpendPct}%` }} />
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="1"
                        value={baseSavPct}
                        onChange={(e) => handleSplitPctAdjust(e.target.value)}
                        className="money-split-range-input"
                        aria-label={`Ajustar porcentaje ahorro ${activeCurrency}`}
                      />
                    </div>
                  </div>
                )}

                <span className="money-auto-spend-formula">
                  {isEs ? 'Para gastar:' : 'To spend:'}{' '}
                  <strong>{formatCurrency(activeAcc.baseSpendBudget, activeCurrency)}</strong> ({baseSpendPct}%)
                </span>
              </div>
            </div>

            {/* BLOQUE B: RECUADROS DEL DINERO TOTAL DISPONIBLE CON PORCENTAJES Y ANIMACIONES EN CÍRCULO */}
            <div className="money-gauges-grid three-gauges" style={{ marginTop: 14 }}>
              <LiquidGaugeCard
                idKey={`${activeCurrency}-avail`}
                title={isEs ? 'Disponible para gastar' : 'Available to spend'}
                pct={spendRemainingPct}
                amountText={formatCurrency(activeAcc.spendRemaining, activeCurrency)}
                subText={
                  activeAcc.spendRemaining >= 0
                    ? isEs
                      ? `De ${formatCurrency(spendBudgetBase, activeCurrency)} para gastar`
                      : `Of ${formatCurrency(spendBudgetBase, activeCurrency)} budget`
                    : isEs
                      ? `Excedido en ${formatCurrency(Math.abs(activeAcc.spendRemaining), activeCurrency)}`
                      : `Over by ${formatCurrency(Math.abs(activeAcc.spendRemaining), activeCurrency)}`
                }
                accentColor={activeMeta.tint}
                softColor={activeMeta.softBg}
                alert={activeAcc.spendRemaining < 0}
              />

              <LiquidGaugeCard
                idKey={`${activeCurrency}-save`}
                title={isEs ? 'Ahorro protegido' : 'Protected savings'}
                pct={savingsPctOfTotal}
                amountText={formatCurrency(activeAcc.currentSavings, activeCurrency)}
                subText={
                  isEs
                    ? `${savingsPctOfTotal}% de ${formatCurrency(totalBase, activeCurrency)}`
                    : `${savingsPctOfTotal}% of ${formatCurrency(totalBase, activeCurrency)}`
                }
                accentColor="#1F7A6E"
                softColor="rgba(31, 122, 110, 0.13)"
              />

              <LiquidGaugeCard
                idKey={`${activeCurrency}-spent`}
                title={isEs ? 'Gastado este mes' : 'Spent this month'}
                pct={spendUsedPct}
                amountText={formatCurrency(activeAcc.totalSpent, activeCurrency)}
                subText={
                  isEs
                    ? `Total actual: ${formatCurrency(activeAcc.totalUpdated, activeCurrency)}`
                    : `Updated total: ${formatCurrency(activeAcc.totalUpdated, activeCurrency)}`
                }
                accentColor={spendUsedPct >= 80 ? '#D97706' : '#C43A4D'}
                softColor={spendUsedPct > 100 ? 'rgba(214, 69, 93, 0.14)' : 'rgba(196, 58, 77, 0.1)'}
                alert={spendUsedPct > 100}
              />
            </div>
          </section>

          {/* BLOQUE C: RECUADRO DE GASTO DIARIO + TABLA DEL DÍA */}
          <section ref={dailySectionRef} className="glass-card money-daily-hub-card">
            <div className="money-register-head">
              <div>
                <div className="money-day-title-row">
                  <h2 className="card-title" style={{ marginBottom: 0 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <Receipt size={18} color="var(--accent)" />
                      {isViewingToday
                        ? isEs
                          ? `Gastos de hoy (${activeMeta.short}) · ${formattedSelectedDate}`
                          : `Today's expenses (${activeMeta.short}) · ${formattedSelectedDate}`
                        : isEs
                          ? `Gastos del ${formattedSelectedDate} (${activeMeta.short})`
                          : `Expenses for ${formattedSelectedDate} (${activeMeta.short})`}
                    </span>
                  </h2>
                  {!isViewingToday && (
                    <SpringButton className="btn-soft money-back-today-btn" onClick={handleJumpToday}>
                      {isEs ? 'Volver a hoy' : 'Back to today'}
                    </SpringButton>
                  )}
                </div>
                <p className="themes-helper-text" style={{ marginTop: 4 }}>
                  {isEs
                    ? 'Cada día nuevo se reinicia en blanco automáticamente y guarda los gastos anteriores en tu calendario.'
                    : 'Resets blank automatically each new day while saving previous days in your calendar.'}
                </p>
              </div>
              {!selectedInPeriod && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span className="money-out-period-pill">
                    {isEs ? 'Día fuera del mes actual' : 'Outside current month'}
                  </span>
                  <SpringButton
                    className="btn-soft"
                    onClick={handleIncludeSelectedDayInPeriod}
                    style={{ fontSize: '0.78rem', padding: '5px 11px' }}
                  >
                    {isEs ? 'Incluir día' : 'Include day'}
                  </SpringButton>
                </div>
              )}
            </div>

            <form className="money-entry-form" onSubmit={handleSubmitExpense}>
              <div className="money-daily-input-row">
                <input
                  type="text"
                  id="input-money-desc"
                  className="pill-input"
                  placeholder={
                    isEs
                      ? '¿En qué gastaste? (ej. Almuerzo, Mercado, Pasaje...)'
                      : 'What did you buy? (e.g. Lunch, Groceries, Bus...)'
                  }
                  value={desc}
                  onChange={(e) => {
                    setDesc(e.target.value);
                    if (formError) setFormError('');
                  }}
                />

                <input
                  type="number"
                  id="input-money-amount"
                  step={activeCurrency === 'COP' ? '100' : '0.01'}
                  min="0"
                  className="pill-input money-amount-input"
                  placeholder={isEs ? `Monto (${activeMeta.short})` : `Amount (${activeMeta.short})`}
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    if (formError) setFormError('');
                  }}
                />

                <SpringButton
                  type="submit"
                  id="btn-money-submit"
                  className="btn-primary money-submit-btn expense"
                >
                  <Plus size={16} />
                  {isEs ? 'Agregar' : 'Add'}
                </SpringButton>
              </div>

              {formError && (
                <p
                  role="alert"
                  style={{
                    margin: '4px 0 0',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    color: '#B42341',
                  }}
                >
                  {formError}
                </p>
              )}

              {/* Direct Visual Category Chips (NO dropdown) */}
              <div className="money-visual-field">
                <span className="money-visual-label">
                  {isEs ? 'Categoría' : 'Category'}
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

              <input
                type="text"
                className="pill-input money-note-input"
                placeholder={isEs ? 'Nota rápida (opcional)...' : 'Quick note (optional)...'}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </form>

            {/* Inline Daily Expenses Table */}
            <div className="money-inline-table-wrap">
              <div className="money-inline-table-head">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <h3 className="money-inline-table-title" style={{ marginBottom: 0 }}>
                    {showAllPeriodMovements
                      ? isEs
                        ? `Gastos del mes en ${activeMeta.short}`
                        : `Monthly expenses in ${activeMeta.short}`
                      : isEs
                        ? `Gastos del día (${selectedDate})`
                        : `Daily expenses (${selectedDate})`}
                  </h3>
                  <span
                    className={`money-day-total-pill ${selectedDayActiveExpense > 0 ? 'has-val' : ''}`}
                    style={
                      selectedDayActiveExpense > 0
                        ? { background: activeMeta.softBg, color: activeMeta.tint }
                        : undefined
                    }
                  >
                    {activeMeta.flag} {formatCurrency(selectedDayActiveExpense, activeCurrency)}
                  </span>
                </div>

                <SpringButton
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
                </SpringButton>
              </div>

              <div className="pdf-table-scroll">
                <table className="pdf-control-table">
                  <thead>
                    <tr>
                      {showAllPeriodMovements && <th>{isEs ? 'Día' : 'Day'}</th>}
                      <th>{isEs ? 'Concepto' : 'Concept'}</th>
                      <th>{isEs ? 'Categoría' : 'Category'}</th>
                      <th>{isEs ? 'Monto' : 'Amount'}</th>
                      <th aria-label="Acciones" />
                    </tr>
                  </thead>
                  <tbody>
                    {dailyTableMovements.length === 0 ? (
                      <tr>
                        <td colSpan={showAllPeriodMovements ? 5 : 4} className="pdf-empty-row">
                          <div className="pdf-empty-inline">
                            <img src={SPRITES.curious} alt="" style={{ width: 40, height: 40, objectFit: 'contain' }} />
                            <span>
                              {isEs
                                ? `Sin gastos registrados en ${activeMeta.short} para este día.`
                                : `No expenses recorded in ${activeMeta.short} for this day.`}
                            </span>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      dailyTableMovements.map((tr) => {
                        const cur = normalizeCurrency(tr.currency);
                        const isNeg = tr.type === 'expense' || tr.type === 'savings_withdraw';
                        return (
                          <tr key={tr.id} className="pdf-movement-row">
                            {showAllPeriodMovements && <td className="pdf-col-nowrap">{tr.date}</td>}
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
                            <td className={`pdf-col-bold pdf-col-nowrap ${isNeg ? 'pdf-col-danger' : 'pdf-col-savings'}`}>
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
        </motion.div>
      </AnimatePresence>

      {/* =====================================================================
          3. CALENDARIO FINANCIERO (REINICIO DIARIO & MENSUAL + HISTORIAL)
         ===================================================================== */}
      <section className="glass-card money-top-calendar-card">
        <div className="money-period-toolbar">
          <div className="money-period-info">
            <span className="money-period-badge">
              <CalendarIcon size={14} />
              {periodLabel}
            </span>
          </div>

          <div className="money-period-toolbar-actions">
            <SpringButton
              id="btn-new-period"
              className="btn-soft"
              onClick={() => {
                const bounds = getCalendarMonthBounds(effectiveToday);
                setNewStart(bounds.startDate);
                setNewEnd(bounds.endDate);
                setShowResetMonthForm((v) => !v);
              }}
            >
              <RotateCcw size={14} />
              {isEs ? 'Reiniciar mes / fechas' : 'Reset month / dates'}
            </SpringButton>
          </div>
        </div>

        {showResetMonthForm && (
          <form className="money-new-period-box" onSubmit={handleApplyResetMonth}>
            <strong>
              {isEs
                ? 'Reiniciar montos para el nuevo mes (tus gastos pasados se mantienen guardados en el calendario)'
                : 'Reset balances for the new month (past expenses stay saved in the calendar)'}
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
                  {isEs ? 'Borrar también gastos dentro de estas fechas' : 'Also clear expenses inside these dates'}
                </span>
              </label>
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              <SpringButton className="btn-soft" onClick={() => setShowResetMonthForm(false)}>
                {isEs ? 'Cancelar' : 'Cancel'}
              </SpringButton>
              <SpringButton type="submit" className="btn-primary">
                <RotateCcw size={14} />
                {isEs ? 'Confirmar reinicio' : 'Confirm reset'}
              </SpringButton>
            </div>
          </form>
        )}

        <div className="money-cal-header" style={{ marginTop: 14 }}>
          <h2 className="card-title" style={{ marginBottom: 0 }}>
            {t.months[viewMonth]} {viewYear}
          </h2>
          <div className="money-cal-nav">
            <SpringButton className="icon-mini-btn" onClick={() => handleChangeMonth(-1)} aria-label="Mes anterior">
              <ChevronLeft size={16} />
            </SpringButton>
            <SpringButton className="btn-soft money-today-btn" onClick={handleJumpToday}>
              {isEs ? 'Hoy' : 'Today'}
            </SpringButton>
            <SpringButton className="icon-mini-btn" onClick={() => handleChangeMonth(1)} aria-label="Mes siguiente">
              <ChevronRight size={16} />
            </SpringButton>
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
              ? ` · ${isEs ? 'Monto ingresado' : 'Added'}: ${act.initialBalances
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
            {isEs ? 'Monto ingresado' : 'Amount added'}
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
            {isEs ? `Toca un día para ver sus gastos (${selectedDate})` : `Tap a day to view its expenses (${selectedDate})`}
          </span>
        </div>
      </section>

      {/* =====================================================================
          4. RESUMEN GENERAL (3 DIVISAS) + RESUMEN POR DÍA + EXCEL / CSV
         ===================================================================== */}
      <section className="glass-card pdf-table-card">
        <div className="pdf-table-head">
          <h2>{isEs ? 'Resumen General por Divisa' : 'General Summary by Currency'}</h2>
          <span className="pdf-table-chip">
            <ShieldCheck size={13} />
            {periodLabel}
          </span>
        </div>
        <div className="pdf-table-scroll">
          <table className="pdf-control-table is-compact-summary">
            <thead>
              <tr>
                <th>{isEs ? 'Cuenta' : 'Account'}</th>
                <th>{isEs ? 'Monto Total' : 'Total'}</th>
                <th>{isEs ? 'Ahorros' : 'Savings'}</th>
                <th>{isEs ? 'Gastado' : 'Spent'}</th>
                <th>{isEs ? 'Disponible' : 'Available'}</th>
                <th>{isEs ? 'Total Actual' : 'Updated'}</th>
              </tr>
            </thead>
            <tbody>
              {DISPLAY_CURRENCY_ORDER.map((cur) => {
                const a = periodData.accounts[cur];
                const meta = CURRENCY_META[cur];
                return (
                  <tr
                    key={cur}
                    className={`pdf-clickable-row ${cur === activeCurrency ? 'is-selected-row' : ''}`}
                    onClick={() => setActiveCurrency(cur)}
                  >
                    <td className="pdf-col-account">
                      <span className="money-cur-pill compact" style={{ background: meta.softBg, color: meta.tint }}>
                        {meta.flag}
                      </span>
                      <strong>{meta.accountName[state.lang]}</strong>
                    </td>
                    <td className="pdf-col-nowrap">
                      <AnimatedCurrencyValue value={a.totalInitial} currency={cur} />
                    </td>
                    <td className="pdf-col-savings pdf-col-nowrap">
                      <AnimatedCurrencyValue value={a.currentSavings} currency={cur} />
                    </td>
                    <td className="pdf-col-spent pdf-col-nowrap">
                      <AnimatedCurrencyValue value={a.totalSpent} currency={cur} />
                    </td>
                    <td className={`pdf-col-bold pdf-col-nowrap ${a.spendRemaining < 0 ? 'pdf-col-danger' : 'pdf-col-available'}`}>
                      <AnimatedCurrencyValue value={a.spendRemaining} currency={cur} />
                    </td>
                    <td className="pdf-col-bold pdf-col-nowrap">
                      <AnimatedCurrencyValue value={a.totalUpdated} currency={cur} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="glass-card pdf-table-card">
        <div className="pdf-table-head">
          <h2>{isEs ? 'Resumen de Gastos por Día' : 'Daily Expense Summary'}</h2>
          <span className="pdf-table-chip">
            {periodData.dailySummaryRows.length} {isEs ? 'días con gasto' : 'days with expenses'}
          </span>
        </div>
        <div className="pdf-table-scroll">
          <table className="pdf-control-table">
            <thead>
              <tr>
                <th>{isEs ? 'Día' : 'Day'}</th>
                <th>{isEs ? 'Gastado en USD' : 'Spent in USD'}</th>
                <th>{isEs ? 'Gastado en COP' : 'Spent in COP'}</th>
                <th>{isEs ? 'Gastado en Bs VES' : 'Spent in Bs VES'}</th>
              </tr>
            </thead>
            <tbody>
              {periodData.dailySummaryRows.length === 0 ? (
                <tr>
                  <td colSpan={4} className="pdf-empty-row">
                    {isEs
                      ? 'Aún no hay gastos registrados en este mes.'
                      : 'No expenses recorded in this month yet.'}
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
                    <td>{formatCurrency(row.USD, 'USD')}</td>
                    <td>{formatCurrency(row.COP, 'COP')}</td>
                    <td>{formatCurrency(row.VES, 'VES')}</td>
                  </tr>
                ))
              )}
              <tr className="pdf-total-row">
                <td>{isEs ? 'Total Acumulado' : 'Accumulated Total'}</td>
                <td>{formatCurrency(periodData.dailyTotals.USD, 'USD')}</td>
                <td>{formatCurrency(periodData.dailyTotals.COP, 'COP')}</td>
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
            <h2>{isEs ? 'Descargar hoja de cálculo del mes' : 'Download monthly spreadsheet'}</h2>
            <p>
              {isEs
                ? 'Genera un archivo Excel (.xlsx) con las 4 hojas (Resumen General, Presupuesto, Gastos por Día y Movimientos), listo para Excel o Google Sheets.'
                : 'Generates a 4-sheet Excel (.xlsx) workbook ready for Excel or Google Sheets.'}
            </p>
          </div>
        </div>

        <div className="money-export-actions">
          <SpringButton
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
          </SpringButton>

          <SpringButton
            id="btn-download-csv"
            className="btn-soft"
            onClick={() => downloadPeriodCsv({ transactions: state.transactions, moneyPeriod: activePeriod, lang: state.lang })}
          >
            <FileText size={16} />
            <span>CSV</span>
          </SpringButton>
        </div>
      </section>
    </div>
  );
}
