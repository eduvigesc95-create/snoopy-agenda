import { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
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
  formatAmountInputLive,
  parseAmountInput,
  formatAmountEditable,
  isDateInPeriod,
  formatPeriodLabel,
  computePeriodControlData,
  downloadPeriodExcel,
  downloadPeriodCsv,
} from '../../utils/moneyExport';
import { SPRITES } from '../../assets/sprites';
import { SpringButton } from '../ui/AnimateUI';
import { SPRING_SNAPPY } from '../ui/motionTokens';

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
  // reset monthly amounts to 0 while keeping all previous days' expenses stored in the calendar.
  useEffect(() => {
    if (!state.moneyPeriod?.endDate || !effectiveToday) return;
    const currentMonthKey = effectiveToday.slice(0, 7);
    if (effectiveToday > state.moneyPeriod.endDate && rolledMonthRef.current !== currentMonthKey) {
      rolledMonthRef.current = currentMonthKey;
      const { startDate, endDate } = getCalendarMonthBounds(effectiveToday);
      onResetMoneyPeriod(startDate, endDate, false);
    }
  }, [effectiveToday, state.moneyPeriod?.endDate, onResetMoneyPeriod]);

  const periodData = useMemo(
    () => computePeriodControlData(state.transactions, activePeriod),
    [state.transactions, activePeriod]
  );

  const periodLabel = useMemo(
    () => formatPeriodLabel(activePeriod, t.months, state.lang),
    [activePeriod, t.months, state.lang]
  );

  /* ---- 1. Collapsible "Ingresar montos" unified drawer (USD / COP / Bs VES in one box) ---- */
  const [incomeDrawerOpen, setIncomeDrawerOpen] = useState(false);
  const [incomeCurrency, setIncomeCurrency] = useState('USD');
  const [totalDraft, setTotalDraft] = useState(() =>
    formatAmountEditable(periodData.accounts.USD.baseInitialBalance, 'USD')
  );
  const [savingsDraft, setSavingsDraft] = useState(() =>
    formatAmountEditable(periodData.accounts.USD.baseSavings, 'USD')
  );
  const [showAddFunds, setShowAddFunds] = useState(false);
  const [addFundsDraft, setAddFundsDraft] = useState('');
  const [incomeSavedFeedback, setIncomeSavedFeedback] = useState(false);
  const [confirmFullReset, setConfirmFullReset] = useState(false);

  const selectIncomeCurrency = (cur) => {
    setIncomeCurrency(cur);
    const acc = periodData.accounts[cur];
    setTotalDraft(formatAmountEditable(acc.baseInitialBalance, cur));
    setSavingsDraft(formatAmountEditable(acc.baseSavings, cur));
    setShowAddFunds(false);
    setAddFundsDraft('');
    setIncomeSavedFeedback(false);
  };

  const toggleIncomeDrawer = () => {
    setIncomeDrawerOpen((wasOpen) => {
      if (!wasOpen) {
        const acc = periodData.accounts[incomeCurrency];
        setTotalDraft(formatAmountEditable(acc.baseInitialBalance, incomeCurrency));
        setSavingsDraft(formatAmountEditable(acc.baseSavings, incomeCurrency));
      }
      return !wasOpen;
    });
  };

  /* ---- 2. Daily expenses form (US format for USD, Latin for COP/VES + collapsible quick categories) ---- */
  const [expenseCurrency, setExpenseCurrency] = useState('USD');
  const [desc, setDesc] = useState('');
  const [amountDraft, setAmountDraft] = useState('');
  const [categoryId, setCategoryId] = useState(null);
  const [quickCatsOpen, setQuickCatsOpen] = useState(false);
  const [formError, setFormError] = useState('');
  const [showAllPeriodMovements, setShowAllPeriodMovements] = useState(false);
  const amountInputRef = useRef(null);

  const handleSelectExpenseCurrency = (nextCur) => {
    if (nextCur === expenseCurrency) return;
    const numeric = parseAmountInput(amountDraft, expenseCurrency);
    setExpenseCurrency(nextCur);
    setAmountDraft(numeric > 0 ? formatAmountEditable(numeric, nextCur) : '');
  };

  /* ---- 3. Automatic daily rollover for calendar & daily table ---- */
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

  /* ---- 4. Monthly reset drawer ---- */
  const [showResetMonthForm, setShowResetMonthForm] = useState(false);
  const [newStart, setNewStart] = useState(() => getCalendarMonthBounds(effectiveToday).startDate);
  const [newEnd, setNewEnd] = useState(() => getCalendarMonthBounds(effectiveToday).endDate);
  const [clearOldInRange, setClearOldInRange] = useState(false);

  /* ---- 5. Excel export feedback ---- */
  const [exportStatus, setExportStatus] = useState('idle');

  const incomeMeta = CURRENCY_META[incomeCurrency];
  const incomeAcc = periodData.accounts[incomeCurrency];
  const incomeBaseInit = incomeAcc.baseInitialBalance;
  const incomeSavPct = incomeBaseInit > 0 ? Math.round((incomeAcc.baseSavings / incomeBaseInit) * 100) : 0;
  const incomeSpendPct = incomeBaseInit > 0 ? 100 - incomeSavPct : 0;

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

  // Daily table movements: selected day by default (auto-resets blank each new day), across all 3 currencies
  const dailyTableMovements = useMemo(() => {
    if (showAllPeriodMovements) {
      return [...periodData.periodTx].sort((a, b) =>
        String(b.date || '').localeCompare(String(a.date || ''))
      );
    }
    return (state.transactions || []).filter((tr) => tr.date === selectedDate);
  }, [state.transactions, periodData.periodTx, selectedDate, showAllPeriodMovements]);

  const selectedDayExpenseTotals = useMemo(() => {
    const totals = { USD: 0, COP: 0, VES: 0 };
    (state.transactions || [])
      .filter((tr) => tr.date === selectedDate && tr.type === 'expense')
      .forEach((tr) => {
        const cur = normalizeCurrency(tr.currency);
        totals[cur] += Number(tr.amount) || 0;
      });
    return totals;
  }, [state.transactions, selectedDate]);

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

  // Update total amount (US format for USD, Latin format for COP & VES)
  const handleTotalDraftChange = (raw) => {
    const formatted = formatAmountInputLive(raw, incomeCurrency);
    setTotalDraft(formatted);
    const val = Math.max(0, Number(parseAmountInput(formatted, incomeCurrency).toFixed(2)));
    const nextDate = val > 0 ? incomeAcc.initialDate || effectiveToday : incomeAcc.initialDate;
    const nextSavings = Math.min(val, incomeAcc.baseSavings);
    if (nextSavings !== incomeAcc.baseSavings) {
      setSavingsDraft(formatAmountEditable(nextSavings, incomeCurrency));
    }
    onUpdateMoneyPeriod({
      accounts: {
        [incomeCurrency]: {
          initialBalance: val,
          initialDate: nextDate,
          savings: nextSavings,
          spendBudget: Math.max(0, Number((val - nextSavings).toFixed(2))),
        },
      },
    });
  };

  // "+ Sumar monto": adds an extra amount to the selected currency's total
  const handleAddMoreFunds = (e) => {
    e.preventDefault();
    const extra = Number(parseAmountInput(addFundsDraft, incomeCurrency).toFixed(2));
    if (Number.isNaN(extra) || extra <= 0) return;
    const nextTotal = Number((incomeAcc.baseInitialBalance + extra).toFixed(2));
    const nextSavings = Math.min(nextTotal, incomeAcc.baseSavings);
    setTotalDraft(formatAmountEditable(nextTotal, incomeCurrency));
    onUpdateMoneyPeriod({
      accounts: {
        [incomeCurrency]: {
          initialBalance: nextTotal,
          initialDate: effectiveToday,
          savings: nextSavings,
          spendBudget: Math.max(0, Number((nextTotal - nextSavings).toFixed(2))),
        },
      },
    });
    setAddFundsDraft('');
    setShowAddFunds(false);
  };

  // Update savings amount (auto-subtracts from total)
  const handleSavingsDraftChange = (raw) => {
    const formatted = formatAmountInputLive(raw, incomeCurrency);
    const requested = Math.max(0, Number(parseAmountInput(formatted, incomeCurrency).toFixed(2)));
    const maxInit = incomeAcc.baseInitialBalance;
    const clampedSavings = Math.min(maxInit, requested);
    setSavingsDraft(
      requested > maxInit ? formatAmountEditable(clampedSavings, incomeCurrency) : formatted
    );
    const nextSpend = Math.max(0, Number((maxInit - clampedSavings).toFixed(2)));
    onUpdateMoneyPeriod({
      accounts: {
        [incomeCurrency]: {
          initialBalance: maxInit,
          savings: clampedSavings,
          spendBudget: nextSpend,
        },
      },
    });
  };

  const handleSplitPctAdjust = (nextSavingsPct) => {
    const totalInit = incomeAcc.baseInitialBalance;
    if (totalInit <= 0) return;
    const pct = Math.max(0, Math.min(100, Number(nextSavingsPct) || 0));
    const nextSav = Number(((totalInit * pct) / 100).toFixed(2));
    const nextSpend = Math.max(0, Number((totalInit - nextSav).toFixed(2)));
    setSavingsDraft(formatAmountEditable(nextSav, incomeCurrency));
    onUpdateMoneyPeriod({
      accounts: {
        [incomeCurrency]: {
          initialBalance: totalInit,
          savings: nextSav,
          spendBudget: nextSpend,
        },
      },
    });
  };

  const handleSaveIncomeAmounts = () => {
    const val = Math.max(0, Number(parseAmountInput(totalDraft, incomeCurrency).toFixed(2)));
    const reqSav = Math.max(0, Number(parseAmountInput(savingsDraft, incomeCurrency).toFixed(2)));
    const clampedSav = Math.min(val, reqSav);
    const nextSpend = Math.max(0, Number((val - clampedSav).toFixed(2)));
    const nextDate = val > 0 ? incomeAcc.initialDate || effectiveToday : incomeAcc.initialDate;

    setTotalDraft(formatAmountEditable(val, incomeCurrency));
    setSavingsDraft(formatAmountEditable(clampedSav, incomeCurrency));
    onUpdateMoneyPeriod({
      accounts: {
        [incomeCurrency]: {
          initialBalance: val,
          initialDate: nextDate,
          savings: clampedSav,
          spendBudget: nextSpend,
        },
      },
    });
    setIncomeSavedFeedback(true);
    setTimeout(() => setIncomeSavedFeedback(false), 1800);
  };

  const handleSubmitExpense = (e) => {
    e.preventDefault();
    const num = Number(parseAmountInput(amountDraft, expenseCurrency).toFixed(2));
    if (!desc.trim()) {
      setFormError(
        isEs
          ? 'Escribe en qué gastaste o elige un acceso rápido (ej. Mercado, Transporte...).'
          : 'Enter what you spent on or pick a quick shortcut.'
      );
      return;
    }
    if (Number.isNaN(num) || num <= 0) {
      setFormError(isEs ? 'Ingresa un monto mayor a 0.' : 'Enter an amount greater than 0.');
      return;
    }
    setFormError('');

    const chosenCatItem = categoryId
      ? PDF_EXPENSE_CATEGORY_ITEMS.find((c) => c.id === categoryId)
      : null;
    const finalCategory = chosenCatItem ? chosenCatItem.label[state.lang] : desc.trim();

    onAddTransaction(
      desc,
      num,
      'expense',
      finalCategory,
      selectedDate,
      expenseCurrency,
      ''
    );
    setDesc('');
    setAmountDraft('');
    setCategoryId(null);
  };

  const handleConfirmFullResetToZero = () => {
    const bounds = getCalendarMonthBounds(effectiveToday);
    onResetMoneyPeriod(bounds.startDate, bounds.endDate, true, true);
    setTotalDraft('');
    setSavingsDraft('');
    setAddFundsDraft('');
    setShowAddFunds(false);
    setExpenseCurrency('USD');
    setCategoryId(null);
    setQuickCatsOpen(false);
    setDesc('');
    setAmountDraft('');
    setFormError('');
    handleSelectDate(effectiveToday, false);
    setConfirmFullReset(false);
  };

  const handleApplyResetMonth = (e) => {
    e.preventDefault();
    const sDate = newStart || getCalendarMonthBounds(effectiveToday).startDate;
    const eDate = newEnd && newEnd >= sDate ? newEnd : sDate;
    onResetMoneyPeriod(sDate, eDate, clearOldInRange, false);
    setTotalDraft('');
    setSavingsDraft('');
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
              ? 'Ingresa tus montos totales, registra gastos diarios y revisa tus 3 monedas de un vistazo.'
              : 'Enter your total funds, log daily expenses, and view all 3 currencies at a glance.'}
          </p>
        </div>
        <img src={SPRITES.soda} alt="Snoopy finanzas" className="page-header-sprite" />
      </div>

      {/* =====================================================================
          1. DESPLEGABLE ÚNICO ARRIBA: "INGRESAR MONTOS" (USD · COP · BS VES)
         ===================================================================== */}
      <section className="glass-card money-income-accordion-card">
        <button
          type="button"
          id="btn-toggle-income-drawer"
          className="money-income-trigger"
          aria-expanded={incomeDrawerOpen}
          onClick={toggleIncomeDrawer}
        >
          <div className="money-income-trigger-left">
            <span className="money-income-trigger-icon">
              <Wallet size={19} />
            </span>
            <div>
              <strong>{isEs ? 'Ingresar montos' : 'Enter amounts'}</strong>
              <span>
                {isEs
                  ? 'Toca aquí para ingresar o editar el monto total y ahorro de USD, Pesos COP y Bs VES'
                  : 'Tap here to set total funds & savings for USD, COP, and Bs VES'}
              </span>
            </div>
          </div>

          <div className="money-income-trigger-right">
            <span className="money-period-badge">
              <CalendarIcon size={13} />
              {periodLabel}
            </span>
            <motion.span
              className="money-income-chevron"
              animate={{ rotate: incomeDrawerOpen ? 180 : 0 }}
              transition={SPRING_SNAPPY}
            >
              <ChevronDown size={19} />
            </motion.span>
          </div>
        </button>

        <AnimatePresence initial={false}>
          {incomeDrawerOpen && (
            <motion.div
              key="income-drawer-body"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              style={{ overflow: 'hidden' }}
            >
              <div className="money-income-drawer-body">
                <div className="money-two-boxes-grid">
                  {/* Recuadro 1: Monto total (estilo americano en USD, latino en COP/VES) + Sumar monto */}
                  <div className="money-tri-box is-initial">
                    <div className="money-box-head-row">
                      <label htmlFor="money-total-unified">
                        <Wallet size={14} />
                        {isEs
                          ? `Monto total (${incomeMeta.flag} ${incomeMeta.short})`
                          : `Total amount (${incomeMeta.flag} ${incomeMeta.short})`}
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
                      id="money-total-unified"
                      type="text"
                      inputMode="decimal"
                      className="pill-input money-big-num-input"
                      value={totalDraft}
                      placeholder={incomeCurrency === 'USD' ? '0.00' : '0,00'}
                      onChange={(e) => handleTotalDraftChange(e.target.value)}
                    />

                    {showAddFunds && (
                      <form className="money-add-funds-row" onSubmit={handleAddMoreFunds}>
                        <input
                          type="text"
                          inputMode="decimal"
                          className="pill-input"
                          placeholder={
                            incomeCurrency === 'USD'
                              ? isEs
                                ? 'Ej. 500.50'
                                : 'e.g. 500.50'
                              : isEs
                                ? 'Ej. 500,50'
                                : 'e.g. 500,50'
                          }
                          value={addFundsDraft}
                          onChange={(e) =>
                            setAddFundsDraft(formatAmountInputLive(e.target.value, incomeCurrency))
                          }
                          autoFocus
                        />
                        <SpringButton type="submit" className="btn-primary">
                          <Plus size={14} />
                          {isEs ? 'Sumar' : 'Add'}
                        </SpringButton>
                      </form>
                    )}

                    <span className="money-auto-spend-formula">
                      {incomeCurrency === 'USD'
                        ? isEs
                          ? 'Formato americano para USD: coma para miles y punto para decimales (ej. 1,500.50).'
                          : 'US format for USD: comma for thousands, dot for decimals (e.g. 1,500.50).'
                        : isEs
                          ? 'Formato latino: punto para miles y coma para decimales (ej. 1.500,50).'
                          : 'Latin format: dot for thousands, comma for decimals (e.g. 1.500,50).'}
                    </span>
                  </div>

                  {/* Recuadro 2: Cuánto colocar en ahorros */}
                  <div className="money-tri-box is-savings">
                    <div className="money-box-head-row">
                      <label htmlFor="money-savings-unified">
                        <PiggyBank size={14} />
                        {isEs ? '¿Cuánto quieres colocar de ahorro?' : 'How much to put in savings?'}
                      </label>
                      <span className="money-pct-chip save">{incomeSavPct}%</span>
                    </div>

                    <input
                      id="money-savings-unified"
                      type="text"
                      inputMode="decimal"
                      className="pill-input money-big-num-input"
                      value={savingsDraft}
                      placeholder={incomeCurrency === 'USD' ? '0.00' : '0,00'}
                      disabled={incomeBaseInit <= 0}
                      onChange={(e) => handleSavingsDraftChange(e.target.value)}
                    />

                    {incomeBaseInit > 0 && (
                      <div className="money-mini-split-wrap" style={{ marginTop: 4 }}>
                        <div className="money-split-bar-track compact">
                          <div className="money-split-fill-save" style={{ width: `${incomeSavPct}%` }} />
                          <div className="money-split-fill-spend" style={{ width: `${incomeSpendPct}%` }} />
                          <input
                            type="range"
                            min="0"
                            max="100"
                            step="1"
                            value={incomeSavPct}
                            onChange={(e) => handleSplitPctAdjust(e.target.value)}
                            className="money-split-range-input"
                            aria-label={`Ajustar porcentaje ahorro ${incomeCurrency}`}
                          />
                        </div>
                      </div>
                    )}

                    <span className="money-auto-spend-formula">
                      {isEs ? 'Queda para gastar:' : 'Left to spend:'}{' '}
                      <strong>{formatCurrency(incomeAcc.baseSpendBudget, incomeCurrency)}</strong> ({incomeSpendPct}%)
                    </span>
                  </div>
                </div>

                {/* Botón Guardar justo después del recuadro de ahorros */}
                <div className="money-drawer-save-row">
                  <SpringButton
                    type="button"
                    id="btn-save-income-amounts"
                    className={`btn-primary money-drawer-save-btn ${incomeSavedFeedback ? 'is-saved' : ''}`}
                    onClick={handleSaveIncomeAmounts}
                  >
                    <CheckCircle2 size={16} />
                    {incomeSavedFeedback
                      ? isEs
                        ? `¡Guardado (${incomeMeta.short})!`
                        : `Saved (${incomeMeta.short})!`
                      : isEs
                        ? 'Guardar'
                        : 'Save'}
                  </SpringButton>
                </div>

                {/* Selector de moneda ABAJO dentro del mismo recuadro */}
                <div className="money-drawer-currency-bar">
                  <span className="money-visual-label">
                    {isEs ? 'Selecciona la moneda que estás ingresando:' : 'Select currency:'}
                  </span>
                  <div className="money-drawer-currency-pills" role="radiogroup" aria-label={isEs ? 'Moneda de ingreso' : 'Income currency'}>
                    {DISPLAY_CURRENCY_ORDER.map((cur) => {
                      const meta = CURRENCY_META[cur];
                      const acc = periodData.accounts[cur];
                      const isSel = incomeCurrency === cur;
                      return (
                        <button
                          key={cur}
                          type="button"
                          role="radio"
                          aria-checked={isSel}
                          className={`money-cur-choice-btn ${isSel ? 'active' : ''}`}
                          style={isSel ? { borderColor: meta.tint, background: meta.softBg } : undefined}
                          onClick={() => selectIncomeCurrency(cur)}
                        >
                          <div className="money-cur-choice-top">
                            <span className="money-cur-choice-flag">{meta.flag}</span>
                            <strong>{meta.accountName[state.lang]}</strong>
                          </div>
                          <span className="money-cur-choice-avail">
                            {isEs ? 'Total:' : 'Total:'} {formatCurrency(acc.totalInitial, cur)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* =====================================================================
          2. GASTOS DIARIOS (JUSTO DESPUÉS DE INGRESAR MONTOS — LO MÁS USADO)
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
                      ? `Gastos del ${formattedSelectedDate}`
                      : `Expenses for ${formattedSelectedDate}`}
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
                ? 'Cada día nuevo arranca en blanco automáticamente y guarda lo gastado en los días anteriores.'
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

        {/* Selector rápido de moneda para el gasto */}
        <div className="money-expense-cur-row" role="radiogroup" aria-label={isEs ? 'Moneda del gasto' : 'Expense currency'}>
          {DISPLAY_CURRENCY_ORDER.map((cur) => {
            const meta = CURRENCY_META[cur];
            const isSel = expenseCurrency === cur;
            return (
              <button
                key={cur}
                type="button"
                role="radio"
                aria-checked={isSel}
                className={`money-exp-cur-pill ${isSel ? 'active' : ''}`}
                style={isSel ? { background: meta.tint, borderColor: meta.tint, color: '#ffffff' } : undefined}
                onClick={() => handleSelectExpenseCurrency(cur)}
              >
                <span>{meta.flag}</span>
                <span>{meta.short}</span>
              </button>
            );
          })}
        </div>

        <form className="money-entry-form" onSubmit={handleSubmitExpense}>
          <div className="money-daily-top-stack">
            <div className="money-daily-fields-row">
              <input
                type="text"
                id="input-money-desc"
                className="pill-input"
                placeholder={
                  isEs
                    ? '¿En qué gastaste? (ej. Almuerzo, Café, Pasaje...)'
                    : 'What did you buy? (e.g. Lunch, Coffee, Bus...)'
                }
                value={desc}
                onChange={(e) => {
                  setDesc(e.target.value);
                  if (categoryId) setCategoryId(null);
                  if (formError) setFormError('');
                }}
              />

              <input
                ref={amountInputRef}
                type="text"
                inputMode="decimal"
                id="input-money-amount"
                className="pill-input money-amount-input"
                placeholder={
                  expenseCurrency === 'USD'
                    ? isEs
                      ? 'Monto (USD) ej. 15.50'
                      : 'Amount (USD) e.g. 15.50'
                    : isEs
                      ? `Monto (${CURRENCY_META[expenseCurrency].short}) ej. 15,50`
                      : `Amount (${CURRENCY_META[expenseCurrency].short}) e.g. 15,50`
                }
                value={amountDraft}
                onChange={(e) => {
                  setAmountDraft(formatAmountInputLive(e.target.value, expenseCurrency));
                  if (formError) setFormError('');
                }}
              />
            </div>

            {/* Botón Agregar en la parte de arriba, justo debajo del monto */}
            <div className="money-daily-submit-below-amount">
              <SpringButton
                type="submit"
                id="btn-money-submit"
                className="btn-primary money-submit-btn expense"
              >
                <Plus size={16} />
                {isEs ? 'Agregar gasto' : 'Add expense'}
              </SpringButton>
            </div>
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

          {/* Accesos rápidos desplegables: al elegir uno se carga automáticamente en "¿En qué gastaste?" */}
          <div className="money-quick-cats-accordion">
            <button
              type="button"
              id="btn-toggle-quick-cats"
              className="money-quick-cats-trigger"
              aria-expanded={quickCatsOpen}
              onClick={() => setQuickCatsOpen((v) => !v)}
            >
              <span className="money-quick-cats-trigger-left">
                <strong>{isEs ? 'Accesos rápidos' : 'Quick shortcuts'}</strong>
                <span className="money-quick-cats-current">
                  {(() => {
                    const currentCat = categoryId
                      ? PDF_EXPENSE_CATEGORY_ITEMS.find((c) => c.id === categoryId)
                      : null;
                    if (currentCat) return `${currentCat.emoji} ${currentCat.label[state.lang]}`;
                    if (desc.trim()) return `✨ ${desc.trim()}`;
                    return isEs ? 'Opcional — elegir' : 'Optional — pick';
                  })()}
                </span>
              </span>
              <motion.span
                className="money-quick-cats-chevron"
                animate={{ rotate: quickCatsOpen ? 180 : 0 }}
                transition={SPRING_SNAPPY}
              >
                <ChevronDown size={17} />
              </motion.span>
            </button>

            <AnimatePresence initial={false}>
              {quickCatsOpen && (
                <motion.div
                  key="quick-cats-drawer"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  style={{ overflow: 'hidden' }}
                >
                  <div className="money-quick-cats-body">
                    <div
                      className="money-category-visual-grid"
                      role="radiogroup"
                      aria-label={isEs ? 'Accesos rápidos' : 'Quick shortcuts'}
                    >
                      {PDF_EXPENSE_CATEGORY_ITEMS.map((item) => {
                        const active = categoryId === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            className={`money-cat-chip-btn ${active ? 'active' : ''}`}
                            onClick={() => {
                              setCategoryId(item.id);
                              setDesc(item.label[state.lang]);
                              setQuickCatsOpen(false);
                              if (formError) setFormError('');
                              amountInputRef.current?.focus();
                            }}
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
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </form>

        {/* Tabla de gastos del día */}
        <div className="money-inline-table-wrap">
          <div className="money-inline-table-head">
            <div>
              <h3 className="money-inline-table-title">
                {showAllPeriodMovements
                  ? isEs
                    ? `Historial del mes (${periodLabel})`
                    : `Monthly history (${periodLabel})`
                  : isEs
                    ? `Gastos del día (${selectedDate})`
                    : `Daily expenses (${selectedDate})`}
              </h3>
              <div className="money-day-totals-strip">
                {DISPLAY_CURRENCY_ORDER.map((cur) => {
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
                  <th>{isEs ? 'Moneda' : 'Currency'}</th>
                  <th>{isEs ? 'Monto' : 'Amount'}</th>
                  <th aria-label="Acciones" />
                </tr>
              </thead>
              <tbody>
                {dailyTableMovements.length === 0 ? (
                  <tr>
                    <td colSpan={showAllPeriodMovements ? 6 : 5} className="pdf-empty-row">
                      <div className="pdf-empty-inline">
                        <img src={SPRITES.curious} alt="" style={{ width: 40, height: 40, objectFit: 'contain' }} />
                        <span>
                          {isEs
                            ? 'Sin gastos registrados para este día. Agrega arriba tu primer gasto.'
                            : 'No expenses recorded for this day yet. Add your first expense above.'}
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  dailyTableMovements.map((tr) => {
                    const cur = normalizeCurrency(tr.currency);
                    const meta = CURRENCY_META[cur];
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
                        <td>
                          <span className="money-cur-pill compact" style={{ background: meta.softBg, color: meta.tint }}>
                            {meta.flag} {meta.short}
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

      {/* =====================================================================
          3. LOS 3 RECUADROS ANIMADOS (DÓLARES · PESOS COP · BOLÍVARES BS VES)
         ===================================================================== */}
      <div className="money-all-currencies-stack">
        {DISPLAY_CURRENCY_ORDER.map((cur) => {
          const meta = CURRENCY_META[cur];
          const acc = periodData.accounts[cur];
          const totalBase = acc.totalInitial;
          const spendBudgetBase = acc.spendBudgetInitial;
          const savingsPct =
            totalBase > 0 ? Math.min(100, Math.round((acc.currentSavings / totalBase) * 100)) : 0;
          const spendRemPct =
            spendBudgetBase > 0
              ? Math.max(0, Math.min(100, Math.round((Math.max(0, acc.spendRemaining) / spendBudgetBase) * 100)))
              : 0;
          const spentPct = acc.spendUsedPct;

          return (
            <section key={cur} className="glass-card money-currency-overview-card">
              <div className="money-currency-overview-head">
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <span className="money-cur-pill" style={{ background: meta.softBg, color: meta.tint }}>
                    {meta.flag} {meta.accountName[state.lang]}
                  </span>
                  <span className="money-overview-total-tag">
                    {isEs ? 'Monto total:' : 'Total:'}{' '}
                    <strong>{formatCurrency(acc.totalInitial, cur)}</strong>
                  </span>
                </div>
                <SpringButton
                  className="btn-soft"
                  style={{ fontSize: '0.76rem', padding: '5px 12px' }}
                  onClick={() => {
                    selectIncomeCurrency(cur);
                    setIncomeDrawerOpen(true);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                >
                  <PlusCircle size={13} />
                  {isEs ? 'Editar / Sumar' : 'Edit / Add'}
                </SpringButton>
              </div>

              <div className="money-gauges-grid three-gauges">
                <LiquidGaugeCard
                  idKey={`card-${cur}-avail`}
                  title={isEs ? 'Disponible para gastar' : 'Available to spend'}
                  pct={spendRemPct}
                  amountText={formatCurrency(acc.spendRemaining, cur)}
                  subText={
                    acc.spendRemaining >= 0
                      ? isEs
                        ? `De ${formatCurrency(spendBudgetBase, cur)} para gastar`
                        : `Of ${formatCurrency(spendBudgetBase, cur)} budget`
                      : isEs
                        ? `Excedido en ${formatCurrency(Math.abs(acc.spendRemaining), cur)}`
                        : `Over by ${formatCurrency(Math.abs(acc.spendRemaining), cur)}`
                  }
                  accentColor={meta.tint}
                  softColor={meta.softBg}
                  alert={acc.spendRemaining < 0}
                />

                <LiquidGaugeCard
                  idKey={`card-${cur}-save`}
                  title={isEs ? 'Ahorros' : 'Savings'}
                  pct={savingsPct}
                  amountText={formatCurrency(acc.currentSavings, cur)}
                  subText={
                    acc.savingsUsedByOverflow > 0
                      ? isEs
                        ? `-${formatCurrency(acc.savingsUsedByOverflow, cur)} restados por exceso`
                        : `-${formatCurrency(acc.savingsUsedByOverflow, cur)} used for overflow`
                      : isEs
                        ? `${savingsPct}% apartado del total`
                        : `${savingsPct}% saved of total`
                  }
                  accentColor={acc.savingsUsedByOverflow > 0 ? '#D97706' : '#1F7A6E'}
                  softColor={
                    acc.savingsUsedByOverflow > 0
                      ? 'rgba(217, 119, 6, 0.14)'
                      : 'rgba(31, 122, 110, 0.13)'
                  }
                  alert={acc.savingsUsedByOverflow > 0}
                />

                <LiquidGaugeCard
                  idKey={`card-${cur}-spent`}
                  title={isEs ? 'Gastado este mes' : 'Spent this month'}
                  pct={spentPct}
                  amountText={formatCurrency(acc.totalSpent, cur)}
                  subText={
                    isEs
                      ? `Total actual: ${formatCurrency(acc.totalUpdated, cur)}`
                      : `Updated total: ${formatCurrency(acc.totalUpdated, cur)}`
                  }
                  accentColor={spentPct >= 80 ? '#D97706' : '#C43A4D'}
                  softColor={spentPct > 100 ? 'rgba(214, 69, 93, 0.14)' : 'rgba(196, 58, 77, 0.1)'}
                  alert={spentPct > 100}
                />
              </div>
            </section>
          );
        })}
      </div>

      {/* =====================================================================
          4. CALENDARIO FINANCIERO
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
          5. RESUMEN GENERAL POR DIVISA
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
                  <tr key={cur}>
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

      {/* =====================================================================
          6. RESUMEN DE GASTOS POR DÍA
         ===================================================================== */}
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

      {/* =====================================================================
          7. DESCARGAR HOJA DE CÁLCULO (EXCEL .XLSX / CSV)
         ===================================================================== */}
      <section className="glass-card money-export-card">
        <div className="money-export-info">
          <img src={SPRITES.letters} alt="Snoopy hoja de cálculo" className="money-export-sprite" />
          <div>
            <h2>{isEs ? 'Descargar hoja de cálculo del mes' : 'Download monthly spreadsheet'}</h2>
            <p>
              {isEs
                ? 'Genera un archivo Excel (.xlsx) con el resumen general por divisa y, más abajo en la misma hoja, la tabla detallada de gastos (fecha, en qué se gastó, categoría, divisa y monto), listo para Excel o Google Sheets.'
                : 'Generates an Excel (.xlsx) workbook with the currency summary and, right below on the same sheet, the detailed expense table (date, item, category, currency, and amount).'}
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

      {/* =====================================================================
          8. REINICIAR TODO A CERO (AL FINAL DEL DESPLIEGUE)
         ===================================================================== */}
      <section className="glass-card money-bottom-reset-card">
        <div className="money-bottom-reset-row">
          <div>
            <h3>{isEs ? 'Reiniciar todo a cero' : 'Reset all to zero'}</h3>
            <p className="themes-helper-text" style={{ marginTop: 2 }}>
              {isEs
                ? 'Pone en 0 los saldos y ahorros de USD, COP y Bs VES y limpia los gastos registrados.'
                : 'Resets USD, COP, and Bs VES balances and savings to 0 and clears logged expenses.'}
            </p>
          </div>
          <SpringButton
            id="btn-money-reset-all"
            className="btn-soft money-reset-all-btn"
            onClick={() => setConfirmFullReset((v) => !v)}
          >
            <RotateCcw size={15} />
            {isEs ? 'Reiniciar todo a cero' : 'Reset all to zero'}
          </SpringButton>
        </div>

        <AnimatePresence initial={false}>
          {confirmFullReset && (
            <motion.div
              key="money-full-reset-confirm"
              className="money-reset-confirm-bar"
              role="alert"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
            >
              <span>
                {isEs
                  ? '¿Seguro que quieres reiniciar todo Dinero a cero? Se pondrán en 0 los saldos y ahorros de USD, COP y Bs VES y se borrarán los gastos registrados.'
                  : 'Reset all Money data to zero? All USD, COP, and Bs VES balances, savings, and logged expenses will be cleared.'}
              </span>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <SpringButton
                  id="btn-confirm-money-reset-all"
                  className="btn-primary cycle-reset-danger-btn"
                  onClick={handleConfirmFullResetToZero}
                >
                  {isEs ? 'Sí, dejar todo en cero' : 'Yes, reset all to zero'}
                </SpringButton>
                <SpringButton className="btn-soft" onClick={() => setConfirmFullReset(false)}>
                  {isEs ? 'Cancelar' : 'Cancel'}
                </SpringButton>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}
