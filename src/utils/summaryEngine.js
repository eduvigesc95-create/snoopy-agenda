import {
  CURRENCIES,
  formatDateKey,
  parseDateKey,
  shiftDateKey,
  computeDayProgress,
} from '../store/useAgendaStore';
import {
  normalizeCurrency,
  computePeriodControlData,
} from './moneyExport';

/**
 * Returns the inclusive date range { startDate, endDate, dayKeys } for a given
 * timeframe ('day' | 'week' | 'month') anchored around anchorDateKey.
 * Weeks run Monday -> Sunday.
 */
export function getSummaryRange(timeframe, anchorDateKey) {
  const dt = parseDateKey(anchorDateKey);

  if (timeframe === 'day') {
    return {
      startDate: anchorDateKey,
      endDate: anchorDateKey,
      dayKeys: [anchorDateKey],
    };
  }

  if (timeframe === 'week') {
    // JS getDay(): 0 = Sun, 1 = Mon, ..., 6 = Sat -> offset so Monday is start of week
    const dayOfWeek = dt.getDay();
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const mondayKey = shiftDateKey(anchorDateKey, diffToMonday);
    const dayKeys = Array.from({ length: 7 }, (_, i) => shiftDateKey(mondayKey, i));
    return {
      startDate: dayKeys[0],
      endDate: dayKeys[6],
      dayKeys,
    };
  }

  // 'month'
  const year = dt.getFullYear();
  const month = dt.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const dayKeys = Array.from({ length: daysInMonth }, (_, i) =>
    formatDateKey(new Date(year, month, i + 1))
  );
  return {
    startDate: dayKeys[0],
    endDate: dayKeys[dayKeys.length - 1],
    dayKeys,
  };
}

/**
 * Shifts the anchorDateKey forward or backward by one period unit (day / week / month).
 */
export function shiftSummaryAnchor(timeframe, anchorDateKey, delta) {
  if (timeframe === 'day') {
    return shiftDateKey(anchorDateKey, delta);
  }
  if (timeframe === 'week') {
    return shiftDateKey(anchorDateKey, delta * 7);
  }
  const dt = parseDateKey(anchorDateKey);
  const targetMonth = dt.getMonth() + delta;
  const next = new Date(dt.getFullYear(), targetMonth, 1);
  return formatDateKey(next);
}

/**
 * Formats a human-readable label for the active summary range.
 */
export function formatSummaryRangeLabel(timeframe, range, t, lang = 'es') {
  const s = parseDateKey(range.startDate);
  const e = parseDateKey(range.endDate);

  if (timeframe === 'day') {
    return lang === 'es'
      ? `${t.days[s.getDay()]}, ${s.getDate()} de ${t.months[s.getMonth()]} ${s.getFullYear()}`
      : `${t.days[s.getDay()]}, ${t.months[s.getMonth()]} ${s.getDate()}, ${s.getFullYear()}`;
  }

  if (timeframe === 'week') {
    const sMon = (t.months[s.getMonth()] || '').slice(0, 3);
    const eMon = (t.months[e.getMonth()] || '').slice(0, 3);
    if (s.getFullYear() === e.getFullYear()) {
      return `${s.getDate()} ${sMon} – ${e.getDate()} ${eMon} ${e.getFullYear()}`;
    }
    return `${s.getDate()} ${sMon} ${s.getFullYear()} – ${e.getDate()} ${eMon} ${e.getFullYear()}`;
  }

  return `${t.months[s.getMonth()]} ${s.getFullYear()}`;
}

/**
 * Aggregates Money (3 currencies separately), Health (water, sleep, mood, habits),
 * and Calendar (tasks, activities, reminders, priorities) across the selected
 * Daily, Weekly, or Monthly range.
 */
export function computeAgendaSummary({
  state,
  timeframe = 'week',
  anchorDateKey,
  todayKey,
}) {
  const range = getSummaryRange(timeframe, anchorDateKey);
  const { startDate, endDate, dayKeys } = range;
  const daysMap = state?.days || {};
  const habits = Array.isArray(state?.habits) ? state.habits : [];
  const transactions = Array.isArray(state?.transactions) ? state.transactions : [];
  const moneyPeriod = state?.moneyPeriod;

  // Compute active period balances snapshot (for remaining spend & protected savings context)
  const periodSnapshot = computePeriodControlData(transactions, moneyPeriod);

  /* ===================== 1. MONEY AGGREGATION (3 CURRENCIES SEPARATE) ===================== */
  const moneyByCurrency = {};
  CURRENCIES.forEach((cur) => {
    const snap = periodSnapshot.accounts[cur];
    const hasInitialInRange =
      snap.baseInitialBalance > 0 &&
      snap.initialDate &&
      snap.initialDate >= startDate &&
      snap.initialDate <= endDate;

    moneyByCurrency[cur] = {
      currency: cur,
      spent: 0,
      income: hasInitialInRange ? snap.baseInitialBalance : 0,
      initialAddedInRange: hasInitialInRange ? snap.baseInitialBalance : 0,
      savingsNet: 0,
      txCount: 0,
      periodSpendRemaining: snap.spendRemaining,
      periodProtectedSavings: snap.currentSavings,
      periodSpendUsedPct: snap.spendUsedPct,
    };
  });

  const rangeTransactions = transactions
    .filter((tr) => tr?.date && tr.date >= startDate && tr.date <= endDate)
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

  const categoryTotalsMap = {};
  const moneyDailyMap = {};
  dayKeys.forEach((k) => {
    moneyDailyMap[k] = { date: k, COP: 0, USD: 0, VES: 0, txCount: 0 };
  });

  rangeTransactions.forEach((tr) => {
    const cur = normalizeCurrency(tr.currency);
    const amt = Number(tr.amount) || 0;
    const bucket = moneyByCurrency[cur];
    bucket.txCount += 1;

    if (moneyDailyMap[tr.date]) {
      moneyDailyMap[tr.date].txCount += 1;
    }

    if (tr.type === 'expense') {
      bucket.spent += amt;
      if (moneyDailyMap[tr.date]) {
        moneyDailyMap[tr.date][cur] += amt;
      }
      const catName = tr.category || 'Otros';
      const catKey = `${cur}::${catName}`;
      if (!categoryTotalsMap[catKey]) {
        categoryTotalsMap[catKey] = { currency: cur, category: catName, amount: 0, count: 0 };
      }
      categoryTotalsMap[catKey].amount += amt;
      categoryTotalsMap[catKey].count += 1;
    } else if (tr.type === 'income') {
      bucket.income += amt;
    } else if (tr.type === 'savings_add') {
      bucket.savingsNet += amt;
    } else if (tr.type === 'savings_withdraw') {
      bucket.savingsNet -= amt;
    }
  });

  const topCategoriesByCurrency = {};
  CURRENCIES.forEach((cur) => {
    topCategoriesByCurrency[cur] = Object.values(categoryTotalsMap)
      .filter((c) => c.currency === cur && c.amount > 0)
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 4);
  });

  const activeMoneyDays = Object.values(moneyDailyMap).filter(
    (d) => d.COP > 0 || d.USD > 0 || d.VES > 0
  );

  /* ===================== 2. HEALTH AGGREGATION ===================== */
  let waterTotal = 0;
  let waterLoggedDays = 0;
  let waterGoalDays = 0;
  let sleepSum = 0;
  let sleepLoggedDays = 0;
  let sleepMin = null;
  let sleepMax = null;
  const moodCounts = {};
  let totalHabitChecks = 0;
  const perHabitCounts = {};
  habits.forEach((h) => {
    perHabitCounts[h.id] = 0;
  });

  // Only count elapsed days (<= todayKey) in habit denominator so future days don't penalize current week/month
  const elapsedDayKeys = dayKeys.filter((k) => k <= todayKey);
  const effectiveHabitDenominatorDays =
    timeframe === 'day'
      ? 1
      : elapsedDayKeys.length > 0
        ? elapsedDayKeys.length
        : dayKeys.length;

  const healthDailySeries = dayKeys.map((key) => {
    const raw = daysMap[key];
    const water = raw ? Math.max(0, Number(raw.water) || 0) : 0;
    const hasSleep = raw && typeof raw.sleep === 'number' && !Number.isNaN(raw.sleep);
    const sleep = hasSleep ? raw.sleep : null;
    const mood = raw?.mood || null;
    const habitsDoneMap = raw?.habitsDone || {};
    let dayHabitsDone = 0;

    if (water > 0) {
      waterTotal += water;
      waterLoggedDays += 1;
      if (water >= 8) waterGoalDays += 1;
    }

    if (hasSleep) {
      sleepSum += sleep;
      sleepLoggedDays += 1;
      sleepMin = sleepMin === null ? sleep : Math.min(sleepMin, sleep);
      sleepMax = sleepMax === null ? sleep : Math.max(sleepMax, sleep);
    }

    if (mood) {
      moodCounts[mood] = (moodCounts[mood] || 0) + 1;
    }

    habits.forEach((h) => {
      if (habitsDoneMap[h.id]) {
        dayHabitsDone += 1;
        totalHabitChecks += 1;
        perHabitCounts[h.id] = (perHabitCounts[h.id] || 0) + 1;
      }
    });

    return {
      date: key,
      dayNum: Number(key.slice(8)),
      water,
      sleep,
      mood,
      habitsDone: dayHabitsDone,
      habitsTotal: habits.length,
    };
  });

  const waterAvg =
    timeframe === 'day'
      ? waterTotal
      : waterLoggedDays > 0
        ? Number((waterTotal / waterLoggedDays).toFixed(1))
        : 0;
  const sleepAvg =
    sleepLoggedDays > 0 ? Number((sleepSum / sleepLoggedDays).toFixed(1)) : null;

  const moodEntries = Object.entries(moodCounts)
    .map(([id, count]) => ({ id, count }))
    .sort((a, b) => b.count - a.count);
  const dominantMood = moodEntries[0]?.id || null;

  const maxHabitChecks = habits.length * effectiveHabitDenominatorDays;
  const habitsPct =
    maxHabitChecks > 0
      ? Math.min(100, Math.round((totalHabitChecks / maxHabitChecks) * 100))
      : 0;

  const habitBreakdown = habits.map((h) => {
    const doneCount = perHabitCounts[h.id] || 0;
    const pct =
      effectiveHabitDenominatorDays > 0
        ? Math.min(100, Math.round((doneCount / effectiveHabitDenominatorDays) * 100))
        : 0;
    return {
      ...h,
      doneCount,
      targetDays: effectiveHabitDenominatorDays,
      pct,
    };
  });

  /* ===================== 3. CALENDAR AGGREGATION ===================== */
  let totalScheduled = 0;
  let totalCompleted = 0;
  let totalActivities = 0;
  let totalTasks = 0;
  let totalReminders = 0;
  let prioritiesSet = 0;
  let prioritiesDone = 0;
  let perfectDays = 0;
  let activeCalendarDays = 0;
  let bestDay = null;
  const pendingItems = [];
  const dayItemsList = [];

  const calendarDailySeries = dayKeys.map((key) => {
    const raw = daysMap[key];
    const safeRec = raw || { priority: null, todos: [] };
    const todos = Array.isArray(safeRec.todos) ? safeRec.todos : [];
    const prog = computeDayProgress({
      priority: safeRec.priority || null,
      todos,
    });

    if (safeRec.priority?.text) {
      prioritiesSet += 1;
      if (safeRec.priority.done) prioritiesDone += 1;
      if (!safeRec.priority.done) {
        pendingItems.push({
          id: `prio-${key}`,
          date: key,
          text: safeRec.priority.text,
          kind: 'priority',
          time: '',
          reminder: false,
        });
      }
      if (timeframe === 'day') {
        dayItemsList.push({
          id: `prio-${key}`,
          date: key,
          text: safeRec.priority.text,
          done: Boolean(safeRec.priority.done),
          kind: 'priority',
          time: '',
          reminder: false,
        });
      }
    }

    todos.forEach((td) => {
      if (td.kind === 'activity') totalActivities += 1;
      else totalTasks += 1;
      if (td.reminder) totalReminders += 1;
      if (!td.done) {
        pendingItems.push({
          id: td.id,
          date: key,
          text: td.text,
          kind: td.kind || 'task',
          time: td.time || '',
          reminder: Boolean(td.reminder),
        });
      }
      if (timeframe === 'day') {
        dayItemsList.push({
          id: td.id,
          date: key,
          text: td.text,
          done: Boolean(td.done),
          kind: td.kind || 'task',
          time: td.time || '',
          reminder: Boolean(td.reminder),
        });
      }
    });

    totalScheduled += prog.total;
    totalCompleted += prog.done;

    if (prog.total > 0) {
      activeCalendarDays += 1;
      if (prog.pct === 100) perfectDays += 1;
      if (!bestDay || prog.done > bestDay.done || (prog.done === bestDay.done && prog.pct > bestDay.pct)) {
        bestDay = { date: key, done: prog.done, total: prog.total, pct: prog.pct };
      }
    }

    return {
      date: key,
      dayNum: Number(key.slice(8)),
      done: prog.done,
      total: prog.total,
      pct: prog.pct,
    };
  });

  const calendarCompletionPct =
    totalScheduled > 0 ? Math.round((totalCompleted / totalScheduled) * 100) : 0;

  return {
    timeframe,
    range,
    money: {
      byCurrency: moneyByCurrency,
      topCategoriesByCurrency,
      rangeTransactions,
      totalTransactions: rangeTransactions.length,
      dailySeries: Object.values(moneyDailyMap),
      activeMoneyDays,
    },
    health: {
      waterTotal,
      waterAvg,
      waterLoggedDays,
      waterGoalDays,
      sleepAvg,
      sleepLoggedDays,
      sleepMin,
      sleepMax,
      moodEntries,
      dominantMood,
      totalHabitChecks,
      maxHabitChecks,
      habitsPct,
      habitBreakdown,
      dailySeries: healthDailySeries,
      effectiveHabitDenominatorDays,
    },
    calendar: {
      totalScheduled,
      totalCompleted,
      totalPending: Math.max(0, totalScheduled - totalCompleted),
      completionPct: calendarCompletionPct,
      totalActivities,
      totalTasks,
      totalReminders,
      prioritiesSet,
      prioritiesDone,
      perfectDays,
      activeCalendarDays,
      bestDay,
      pendingItems: pendingItems.slice(0, 8),
      dayItemsList,
      dailySeries: calendarDailySeries,
    },
  };
}
