import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase, isSupabaseConfigured, logSupabaseError } from '../supabase';
import { COMPANION_IDS, DEFAULT_THEME_SCHEDULE } from '../data/themes';

const STORAGE_KEY = 'snoopy_agenda_v1';
const AGENDA_TABLE = 'user_agendas';

export const CURRENCIES = ['COP', 'USD', 'VES'];

export const DEFAULT_MONEY_BUDGETS = {
  COP: { savingsPct: 30, savingsFixed: null, spendFixed: null, mode: 'percent' },
  USD: { savingsPct: 30, savingsFixed: null, spendFixed: null, mode: 'percent' },
  VES: { savingsPct: 30, savingsFixed: null, spendFixed: null, mode: 'percent' },
};

export const DEFAULT_CYCLE_ACCOUNTS = {
  COP: { initialBalance: 0, initialDate: '', savings: 0, spendBudget: 0 },
  USD: { initialBalance: 0, initialDate: '', savings: 0, spendBudget: 0 },
  VES: { initialBalance: 0, initialDate: '', savings: 0, spendBudget: 0 },
};

export function formatDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function shiftDateKey(key, deltaDays) {
  const dt = parseDateKey(key);
  dt.setDate(dt.getDate() + deltaDays);
  return formatDateKey(dt);
}

function getDefaultPeriodRange() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const start = new Date(y, m, 1);
  const end = new Date(y, m + 1, 0);
  return {
    startDate: formatDateKey(start),
    endDate: formatDateKey(end),
  };
}

function createDefaultMoneyPeriod() {
  const { startDate, endDate } = getDefaultPeriodRange();
  return {
    startDate,
    endDate,
    accounts: {
      COP: { initialBalance: 0, initialDate: '', savings: 0, spendBudget: 0 },
      USD: { initialBalance: 0, initialDate: '', savings: 0, spendBudget: 0 },
      VES: { initialBalance: 0, initialDate: '', savings: 0, spendBudget: 0 },
    },
  };
}

export function createDefaultMenstrualCycle() {
  return {
    onboarded: false,
    mode: 'track', // 'track' | 'conceive' | 'pregnancy' | 'perimenopause'
    lastPeriodStart: '',
    dueDate: '',
    cycleLength: 28,
    periodLength: 5,
    periodDays: [],
    dailyLogs: {},
    reminders: {
      periodSoon: true,
      periodDaysBefore: 2,
      fertileWindow: true,
      contraceptive: false,
      contraceptiveType: 'pill',
      contraceptiveTime: '21:00',
      hydration: false,
      morningBbt: false,
    },
    privacy: {
      anonymousMode: false,
      pinEnabled: false,
      pinCode: '',
    },
    partnerCode: 'FLO-SNOOPY-2027',
  };
}

function createInitialState(defaultUserName = 'Snoopy Lover') {
  const today = new Date();
  const year = today.getFullYear();
  return {
    userName: (defaultUserName || 'Snoopy Lover').slice(0, 60),
    lang: 'es',
    year,
    wordOfYear: 'depende de ti',
    companion: 'amor',
    skyMode: 'auto',
    themeMode: 'auto',
    themeSchedule: { ...DEFAULT_THEME_SCHEDULE },
    moneyBudgets: {
      COP: { ...DEFAULT_MONEY_BUDGETS.COP },
      USD: { ...DEFAULT_MONEY_BUDGETS.USD },
      VES: { ...DEFAULT_MONEY_BUDGETS.VES },
    },
    moneyPeriod: createDefaultMoneyPeriod(),
    menstrualCycle: createDefaultMenstrualCycle(),
    points: 0,
    updatedAt: 0,
    createdAt: Date.now(),
    days: {},
    goals: [
      { id: 'g1', title: 'Mantener una rutina bonita cada mañana', category: 'Personal', progress: 35 },
      { id: 'g2', title: 'Leer 12 libros este año', category: 'Crecimiento', progress: 20 },
      { id: 'g3', title: 'Ahorrar para un viaje especial', category: 'Finanzas', progress: 45 },
    ],
    content: [
      { id: 'c1', title: 'Peanuts: La película', kind: 'Película', status: 'done', note: 'Clásico reconfortante' },
      { id: 'c2', title: 'Hábitos Atómicos', kind: 'Libro', status: 'in_progress', note: 'Pequeños cambios diarios' },
      { id: 'c3', title: 'Ideas para mi semana creativa', kind: 'Idea', status: 'todo', note: 'Fotografías y journaling' },
    ],
    transactions: [],
    habits: [
      { id: 'h1', label: 'Tomar agua al despertar', emoji: '💧' },
      { id: 'h2', label: 'Caminar 20 minutos', emoji: '🐾' },
      { id: 'h3', label: 'Leer 15 minutos', emoji: '📖' },
      { id: 'h4', label: 'Desconectar pantallas antes de dormir', emoji: '🌙' },
    ],
    resets: {},
    visionItems: [
      {
        id: 'v1',
        title: 'Días tranquilos y con propósito',
        note: 'Avanzar a mi ritmo, celebrando cada paso pequeño.',
        color: '#FCE4EE',
        sprite: 'heart',
      },
      {
        id: 'v2',
        title: 'Creatividad sin prisa',
        note: 'Pintar, escribir y crear cosas que me hagan feliz.',
        color: '#FFF3D6',
        sprite: 'spa',
      },
      {
        id: 'v3',
        title: 'Descanso reparador',
        note: 'Dormir bien y cuidar mi paz mental.',
        color: '#E9E5FF',
        sprite: 'stargazer',
      },
      {
        id: 'v4',
        title: 'Aventuras y metas cumplidas',
        note: 'Atreverme a soñar en grande este año.',
        color: '#E0F2FE',
        sprite: 'glasses',
      },
    ],
  };
}

function sanitizeMoneyBudgets(rawBudgets) {
  const src = rawBudgets && typeof rawBudgets === 'object' ? rawBudgets : {};
  const result = {};
  CURRENCIES.forEach((cur) => {
    const item = src[cur] && typeof src[cur] === 'object' ? src[cur] : {};
    const pct = Number(item.savingsPct);
    const safePct = Number.isFinite(pct) ? Math.max(0, Math.min(100, Math.round(pct))) : 30;
    const sf = item.savingsFixed === null || item.savingsFixed === undefined || item.savingsFixed === ''
      ? null
      : Math.max(0, Number(item.savingsFixed) || 0);
    const spf = item.spendFixed === null || item.spendFixed === undefined || item.spendFixed === ''
      ? null
      : Math.max(0, Number(item.spendFixed) || 0);
    result[cur] = {
      savingsPct: safePct,
      savingsFixed: sf,
      spendFixed: spf,
      mode: item.mode === 'amount' ? 'amount' : 'percent',
    };
  });
  return result;
}

function sanitizeMoneyPeriod(rawPeriod) {
  const fallback = createDefaultMoneyPeriod();
  const src = rawPeriod && typeof rawPeriod === 'object' ? rawPeriod : {};
  const dateRe = /^\d{4}-\d{2}-\d{2}$/;
  const startDate = dateRe.test(String(src.startDate || '')) ? src.startDate : fallback.startDate;
  const endDate = dateRe.test(String(src.endDate || '')) ? src.endDate : fallback.endDate;
  const rawAcc = src.accounts && typeof src.accounts === 'object' ? src.accounts : {};
  const accounts = {};
  CURRENCIES.forEach((cur) => {
    const c = rawAcc[cur] && typeof rawAcc[cur] === 'object' ? rawAcc[cur] : {};
    const hasExplicitInit = c.initialBalance !== undefined && c.initialBalance !== null;
    const rawSavings = Math.max(0, Number(c.savings) || 0);
    const rawSpend = Math.max(0, Number(c.spendBudget) || 0);
    const initialBalance = hasExplicitInit
      ? Math.max(0, Number(c.initialBalance) || 0)
      : Number((rawSavings + rawSpend).toFixed(2));
    const savings = Math.min(initialBalance, rawSavings);
    const spendBudget = Math.max(0, Number((initialBalance - savings).toFixed(2)));
    const initialDate = dateRe.test(String(c.initialDate || '')) ? c.initialDate : '';
    accounts[cur] = {
      initialBalance,
      initialDate,
      savings,
      spendBudget,
    };
  });
  return {
    startDate: startDate <= endDate ? startDate : endDate,
    endDate: endDate >= startDate ? endDate : startDate,
    accounts,
  };
}

function sanitizeMenstrualCycle(raw) {
  const base = createDefaultMenstrualCycle();
  const src = raw && typeof raw === 'object' ? raw : {};
  const dateRe = /^\d{4}-\d{2}-\d{2}$/;
  const validModes = ['track', 'conceive', 'pregnancy', 'perimenopause'];
  const mode = validModes.includes(src.mode) ? src.mode : base.mode;
  const lastPeriodStart = dateRe.test(String(src.lastPeriodStart || '')) ? src.lastPeriodStart : '';
  const dueDate = dateRe.test(String(src.dueDate || '')) ? src.dueDate : '';
  const cycleLength = Math.max(21, Math.min(45, Math.round(Number(src.cycleLength) || 28)));
  const periodLength = Math.max(2, Math.min(10, Math.round(Number(src.periodLength) || 5)));
  const periodDays = Array.isArray(src.periodDays)
    ? [...new Set(src.periodDays.filter((d) => dateRe.test(String(d || ''))))].sort().slice(-365)
    : [];

  const rawLogs = src.dailyLogs && typeof src.dailyLogs === 'object' ? src.dailyLogs : {};
  const dailyLogs = {};
  Object.keys(rawLogs)
    .filter((k) => dateRe.test(k))
    .slice(-400)
    .forEach((k) => {
      const l = rawLogs[k] && typeof rawLogs[k] === 'object' ? rawLogs[k] : {};
      dailyLogs[k] = {
        flow: ['none', 'spotting', 'light', 'medium', 'heavy'].includes(l.flow) ? l.flow : 'none',
        symptoms: Array.isArray(l.symptoms) ? l.symptoms.slice(0, 20) : [],
        moods: Array.isArray(l.moods) ? l.moods.slice(0, 12) : [],
        cervicalFluid: ['dry', 'sticky', 'creamy', 'watery', 'eggwhite'].includes(l.cervicalFluid)
          ? l.cervicalFluid
          : '',
        ovulationTest: ['negative', 'positive', 'peak'].includes(l.ovulationTest)
          ? l.ovulationTest
          : '',
        sexActivity: ['protected', 'unprotected', 'high_drive'].includes(l.sexActivity)
          ? l.sexActivity
          : '',
        contraceptive: ['pill', 'ring', 'patch', 'injection', 'iud'].includes(l.contraceptive)
          ? l.contraceptive
          : '',
        sleepHours:
          l.sleepHours !== null && l.sleepHours !== undefined && l.sleepHours !== ''
            ? Math.max(0, Math.min(24, Number(l.sleepHours) || 0))
            : null,
        waterGlasses:
          l.waterGlasses !== null && l.waterGlasses !== undefined && l.waterGlasses !== ''
            ? Math.max(0, Math.min(30, Math.round(Number(l.waterGlasses) || 0)))
            : null,
        weightKg:
          l.weightKg !== null && l.weightKg !== undefined && l.weightKg !== ''
            ? Math.max(20, Math.min(250, Number(l.weightKg) || 0))
            : null,
        bbt:
          l.bbt !== null && l.bbt !== undefined && l.bbt !== ''
            ? Math.max(34, Math.min(42, Number(l.bbt) || 0))
            : null,
        note: String(l.note || '').slice(0, 400),
      };
    });

  const remSrc = src.reminders && typeof src.reminders === 'object' ? src.reminders : {};
  const privSrc = src.privacy && typeof src.privacy === 'object' ? src.privacy : {};

  return {
    onboarded: Boolean(src.onboarded),
    mode,
    lastPeriodStart,
    dueDate,
    cycleLength,
    periodLength,
    periodDays,
    dailyLogs,
    reminders: {
      periodSoon: remSrc.periodSoon !== undefined ? Boolean(remSrc.periodSoon) : base.reminders.periodSoon,
      periodDaysBefore: Math.max(1, Math.min(7, Math.round(Number(remSrc.periodDaysBefore) || 2))),
      fertileWindow:
        remSrc.fertileWindow !== undefined ? Boolean(remSrc.fertileWindow) : base.reminders.fertileWindow,
      contraceptive: Boolean(remSrc.contraceptive),
      contraceptiveType: ['pill', 'ring', 'patch', 'injection'].includes(remSrc.contraceptiveType)
        ? remSrc.contraceptiveType
        : 'pill',
      contraceptiveTime: String(remSrc.contraceptiveTime || '21:00').slice(0, 5),
      hydration: Boolean(remSrc.hydration),
      morningBbt: Boolean(remSrc.morningBbt),
    },
    privacy: {
      anonymousMode: Boolean(privSrc.anonymousMode),
      pinEnabled: Boolean(privSrc.pinEnabled),
      pinCode: /^\d{4}$/.test(String(privSrc.pinCode || '')) ? String(privSrc.pinCode) : '',
    },
    partnerCode: String(src.partnerCode || base.partnerCode).slice(0, 32),
  };
}

// Strip undefined values and enforce consistent agenda schema before persisting to Supabase
function sanitizeAgendaData(state, createdAtFallback) {
  const cleanJson = JSON.parse(JSON.stringify(state));
  const validLang = cleanJson.lang === 'en' ? 'en' : 'es';
  const validCompanion = COMPANION_IDS.includes(cleanJson.companion)
    ? cleanJson.companion
    : 'amor';
  const validSky = ['auto', 'dawn', 'day', 'sunset', 'night'].includes(cleanJson.skyMode)
    ? cleanJson.skyMode
    : 'auto';
  const validThemeMode = cleanJson.themeMode === 'manual' ? 'manual' : 'auto';
  const rawSched = cleanJson.themeSchedule && typeof cleanJson.themeSchedule === 'object'
    ? cleanJson.themeSchedule
    : {};
  const validThemeSchedule = {
    morning: COMPANION_IDS.includes(rawSched.morning) ? rawSched.morning : DEFAULT_THEME_SCHEDULE.morning,
    afternoon: COMPANION_IDS.includes(rawSched.afternoon) ? rawSched.afternoon : DEFAULT_THEME_SCHEDULE.afternoon,
    night: COMPANION_IDS.includes(rawSched.night) ? rawSched.night : DEFAULT_THEME_SCHEDULE.night,
  };
  const safeYear = Math.max(2020, Math.min(2099, Math.round(Number(cleanJson.year) || new Date().getFullYear())));
  const safePoints = Math.max(0, Math.min(10000000, Math.round(Number(cleanJson.points) || 0)));
  const safeUserName = String(cleanJson.userName || 'Snoopy Lover').trim().slice(0, 60) || 'Snoopy Lover';
  const safeWord = String(cleanJson.wordOfYear || 'depende de ti').slice(0, 60);

  return {
    userName: safeUserName,
    lang: validLang,
    year: safeYear,
    wordOfYear: safeWord,
    companion: validCompanion,
    skyMode: validSky,
    themeMode: validThemeMode,
    themeSchedule: validThemeSchedule,
    moneyBudgets: sanitizeMoneyBudgets(cleanJson.moneyBudgets),
    moneyPeriod: sanitizeMoneyPeriod(cleanJson.moneyPeriod),
    menstrualCycle: sanitizeMenstrualCycle(cleanJson.menstrualCycle),
    points: safePoints,
    updatedAt: Math.max(0, Math.round(Number(cleanJson.updatedAt) || Date.now())),
    createdAt: Math.max(0, Math.round(Number(cleanJson.createdAt) || createdAtFallback || Date.now())),
    days: cleanJson.days && typeof cleanJson.days === 'object' ? cleanJson.days : {},
    goals: Array.isArray(cleanJson.goals) ? cleanJson.goals.slice(0, 200) : [],
    content: Array.isArray(cleanJson.content) ? cleanJson.content.slice(0, 300) : [],
    transactions: Array.isArray(cleanJson.transactions) ? cleanJson.transactions.slice(0, 1000) : [],
    habits: Array.isArray(cleanJson.habits) ? cleanJson.habits.slice(0, 100) : [],
    resets: cleanJson.resets && typeof cleanJson.resets === 'object' ? cleanJson.resets : {},
    visionItems: Array.isArray(cleanJson.visionItems) ? cleanJson.visionItems.slice(0, 100) : [],
  };
}

function buildAgendaRow(state, userId, email, createdAtFallback) {
  const data = sanitizeAgendaData(state, createdAtFallback);
  return {
    user_id: userId,
    email: email && typeof email === 'string' ? email.trim().toLowerCase().slice(0, 320) : null,
    data,
    updated_at_ms: data.updatedAt,
  };
}

export function getDayRecord(days, dateKey) {
  return (
    days[dateKey] || {
      priority: null,
      todos: [],
      water: 0,
      sleep: 7.5,
      mood: null,
      habitsDone: {},
    }
  );
}

export function computeDayProgress(dayRec) {
  const total = dayRec.todos.length + (dayRec.priority && dayRec.priority.text ? 1 : 0);
  if (total === 0) return { pct: 0, done: 0, total: 0 };
  const done =
    dayRec.todos.filter((t) => t.done).length +
    (dayRec.priority && dayRec.priority.text && dayRec.priority.done ? 1 : 0);
  return { pct: Math.round((done / total) * 100), done, total };
}

export function computeStreak(days, todayKey) {
  let streak = 0;
  let cursor = todayKey;
  const todayProg = computeDayProgress(getDayRecord(days, cursor));
  if (todayProg.done === 0) {
    cursor = shiftDateKey(cursor, -1);
  }
  for (let i = 0; i < 365; i++) {
    const rec = days[cursor];
    if (!rec) break;
    const prog = computeDayProgress(rec);
    const habitsCount = Object.values(rec.habitsDone || {}).filter(Boolean).length;
    if (prog.done > 0 || habitsCount > 0) {
      streak += 1;
      cursor = shiftDateKey(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

export function computeLevel(points) {
  return Math.max(1, Math.floor(points / 100) + 1);
}

export function useAgendaStore(accountId = null, defaultUserName = 'Snoopy Lover', userEmail = '') {
  const isCloud = Boolean(isSupabaseConfigured && accountId);
  const storageKey = accountId ? `${STORAGE_KEY}_${accountId}` : STORAGE_KEY;

  const loadLocalForKey = useCallback((key, fallbackName) => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        return { ...createInitialState(fallbackName), ...parsed };
      }
    } catch {
      // ignore corrupted cache
    }
    return createInitialState(fallbackName);
  }, []);

  const [state, setState] = useState(() => loadLocalForKey(storageKey, defaultUserName));
  const [savePulse, setSavePulse] = useState(false);
  const [syncStatus, setSyncStatus] = useState(() => (isCloud ? 'syncing' : 'local'));

  const hydratedRef = useRef(!isCloud);
  const skipNextWriteRef = useRef(false);
  const lastWrittenAtRef = useRef(0);
  const createdAtRef = useRef(Date.now());
  const stateRef = useRef(state);
  stateRef.current = state;

  const mutateState = useCallback((updater) => {
    setState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
      return { ...next, updatedAt: Date.now() };
    });
  }, []);

  const applyCloudRow = useCallback(
    (row, forceApply = false) => {
      if (!row || !row.data || typeof row.data !== 'object') return;
      const cloudData = row.data;
      if (cloudData.createdAt) {
        createdAtRef.current = cloudData.createdAt;
      }
      const cloudUpdated = Number(row.updated_at_ms || cloudData.updatedAt || 0);
      const localUpdated = Number(stateRef.current?.updatedAt || 0);

      // Ignore realtime echoes of our own writes
      if (!forceApply && cloudUpdated > 0 && cloudUpdated === lastWrittenAtRef.current) {
        return;
      }

      if (forceApply || !hydratedRef.current || cloudUpdated > localUpdated) {
        skipNextWriteRef.current = true;
        const merged = {
          ...createInitialState(defaultUserName),
          ...cloudData,
          updatedAt: cloudUpdated || cloudData.updatedAt || Date.now(),
        };
        setState(merged);
        try {
          localStorage.setItem(storageKey, JSON.stringify(merged));
        } catch {
          // ignore cache error
        }
      }
    },
    [defaultUserName, storageKey]
  );

  // Reset local cache & hydration flag when switching signed-in user
  useEffect(() => {
    hydratedRef.current = !isCloud;
    skipNextWriteRef.current = true;
    lastWrittenAtRef.current = 0;
    const localState = loadLocalForKey(storageKey, defaultUserName);
    createdAtRef.current = localState.createdAt || Date.now();
    setState(localState);
    setSyncStatus(isCloud ? 'syncing' : 'local');
  }, [storageKey, defaultUserName, isCloud, loadLocalForKey]);

  // Initial cloud hydration + Supabase Realtime Postgres Changes subscription
  useEffect(() => {
    if (!isCloud || !accountId) return undefined;

    let cancelled = false;
    setSyncStatus('syncing');

    const hydrateFromCloud = async () => {
      try {
        const { data: row, error } = await supabase
          .from(AGENDA_TABLE)
          .select('data, updated_at_ms')
          .eq('user_id', accountId)
          .maybeSingle();

        if (cancelled) return;
        if (error) {
          logSupabaseError(error, 'user_agendas.select', { userId: accountId });
          hydratedRef.current = true;
          setSyncStatus('sync_error');
          return;
        }

        if (row && row.data && typeof row.data === 'object') {
          const cloudUpdated = Number(row.updated_at_ms || row.data.updatedAt || 0);
          const localUpdated = Number(stateRef.current?.updatedAt || 0);

          if (!hydratedRef.current || cloudUpdated >= localUpdated) {
            applyCloudRow(row, true);
            hydratedRef.current = true;
            setSyncStatus('cloud_synced');
          } else {
            // Local offline edits are newer than cloud: push them up
            hydratedRef.current = true;
            const upsertRow = buildAgendaRow(stateRef.current, accountId, userEmail, createdAtRef.current);
            lastWrittenAtRef.current = upsertRow.updated_at_ms;
            const { error: pushErr } = await supabase
              .from(AGENDA_TABLE)
              .upsert(upsertRow, { onConflict: 'user_id' });
            if (cancelled) return;
            if (pushErr) {
              logSupabaseError(pushErr, 'user_agendas.upsert_reconcile', { userId: accountId });
              setSyncStatus('sync_error');
            } else {
              setSyncStatus('cloud_synced');
            }
          }
        } else {
          // Brand-new account: seed independent agenda row in Supabase immediately
          const now = Date.now();
          createdAtRef.current = now;
          const seedState = { ...createInitialState(defaultUserName), updatedAt: now, createdAt: now };
          const seedRow = buildAgendaRow(seedState, accountId, userEmail, now);
          lastWrittenAtRef.current = seedRow.updated_at_ms;
          hydratedRef.current = true;
          skipNextWriteRef.current = true;
          setState(seedRow.data);
          try {
            localStorage.setItem(storageKey, JSON.stringify(seedRow.data));
          } catch {
            // ignore cache error
          }

          const { error: insertErr } = await supabase
            .from(AGENDA_TABLE)
            .upsert(seedRow, { onConflict: 'user_id' });
          if (cancelled) return;
          if (insertErr) {
            logSupabaseError(insertErr, 'user_agendas.seed', { userId: accountId });
            setSyncStatus('sync_error');
          } else {
            setSyncStatus('cloud_synced');
          }
        }
      } catch (err) {
        if (cancelled) return;
        logSupabaseError(err, 'user_agendas.hydrate', { userId: accountId });
        hydratedRef.current = true;
        setSyncStatus('sync_error');
      }
    };

    hydrateFromCloud();

    // Real-time Postgres Changes listener (instant sync across phone, PC, tablet)
    const channel = supabase
      .channel(`user-agenda-${accountId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: AGENDA_TABLE,
          filter: `user_id=eq.${accountId}`,
        },
        (payload) => {
          if (cancelled) return;
          if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
            applyCloudRow(payload.new, false);
            hydratedRef.current = true;
            setSyncStatus('cloud_synced');
          }
        }
      )
      .subscribe((status) => {
        if (cancelled) return;
        if (status === 'SUBSCRIBED' && hydratedRef.current) {
          setSyncStatus((prev) => (prev === 'sync_error' ? 'cloud_synced' : prev));
        }
      });

    // Reconcile automatically when returning online or resuming PWA from background
    const handleReconnect = () => {
      if (document.visibilityState === 'visible') {
        hydrateFromCloud();
      }
    };
    window.addEventListener('online', handleReconnect);
    document.addEventListener('visibilitychange', handleReconnect);

    return () => {
      cancelled = true;
      window.removeEventListener('online', handleReconnect);
      document.removeEventListener('visibilitychange', handleReconnect);
      supabase.removeChannel(channel);
    };
  }, [isCloud, accountId, defaultUserName, userEmail, storageKey, applyCloudRow]);

  const forceCloudSync = useCallback(async () => {
    if (!isCloud || !accountId) return;
    setSyncStatus('syncing');
    try {
      const upsertRow = buildAgendaRow(stateRef.current, accountId, userEmail, createdAtRef.current);
      lastWrittenAtRef.current = upsertRow.updated_at_ms;
      const { error } = await supabase
        .from(AGENDA_TABLE)
        .upsert(upsertRow, { onConflict: 'user_id' });
      if (error) {
        logSupabaseError(error, 'user_agendas.forceSync', { userId: accountId });
        setSyncStatus('sync_error');
      } else {
        setSyncStatus('cloud_synced');
      }
    } catch (err) {
      logSupabaseError(err, 'user_agendas.forceSync.catch', { userId: accountId });
      setSyncStatus('sync_error');
    }
  }, [isCloud, accountId, userEmail]);

  // Save to local cache immediately + debounced upsert to Supabase on every user edit
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
      setSavePulse(true);
      const pulseTimer = setTimeout(() => setSavePulse(false), 900);

      if (!isCloud || !accountId || !hydratedRef.current) {
        return () => clearTimeout(pulseTimer);
      }
      if (skipNextWriteRef.current) {
        skipNextWriteRef.current = false;
        return () => clearTimeout(pulseTimer);
      }

      setSyncStatus('syncing');
      const syncTimer = setTimeout(async () => {
        try {
          const upsertRow = buildAgendaRow(state, accountId, userEmail, createdAtRef.current);
          lastWrittenAtRef.current = upsertRow.updated_at_ms;
          const { error } = await supabase
            .from(AGENDA_TABLE)
            .upsert(upsertRow, { onConflict: 'user_id' });
          if (error) {
            logSupabaseError(error, 'user_agendas.upsert', { userId: accountId });
            setSyncStatus('sync_error');
          } else {
            setSyncStatus('cloud_synced');
          }
        } catch (err) {
          logSupabaseError(err, 'user_agendas.upsert.catch', { userId: accountId });
          setSyncStatus('sync_error');
        }
      }, 400);

      return () => {
        clearTimeout(pulseTimer);
        clearTimeout(syncTimer);
      };
    } catch {
      return undefined;
    }
  }, [state, storageKey, isCloud, accountId, userEmail]);

  const updateSettings = useCallback(
    (patch) => {
      mutateState((prev) => ({ ...prev, ...patch }));
    },
    [mutateState]
  );

  const updateDay = useCallback(
    (dateKey, updater, pointsDelta = 0) => {
      mutateState((prev) => {
        const current = getDayRecord(prev.days, dateKey);
        const next = typeof updater === 'function' ? updater(current) : { ...current, ...updater };
        return {
          ...prev,
          points: Math.max(0, (prev.points || 0) + pointsDelta),
          days: { ...prev.days, [dateKey]: next },
        };
      });
    },
    [mutateState]
  );

  const setPriority = useCallback(
    (dateKey, text) => {
      const trimmed = text.trim();
      updateDay(dateKey, (day) => ({
        ...day,
        priority: trimmed ? { text: trimmed, done: day.priority?.done || false } : null,
      }));
    },
    [updateDay]
  );

  const togglePriority = useCallback(
    (dateKey) => {
      mutateState((prev) => {
        const current = getDayRecord(prev.days, dateKey);
        if (!current.priority) return prev;
        const nextDone = !current.priority.done;
        return {
          ...prev,
          points: Math.max(0, (prev.points || 0) + (nextDone ? 25 : -25)),
          days: {
            ...prev.days,
            [dateKey]: {
              ...current,
              priority: { ...current.priority, done: nextDone },
            },
          },
        };
      });
    },
    [mutateState]
  );

  const addTodo = useCallback(
    (dateKey, textOrPayload, legacyTag = '') => {
      const isObj = typeof textOrPayload === 'object' && textOrPayload !== null;
      const rawText = isObj ? textOrPayload.text : textOrPayload;
      const trimmed = String(rawText || '').trim();
      if (!trimmed) return null;

      const newTodo = {
        id: `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        text: trimmed,
        done: false,
        tag: isObj ? textOrPayload.tag || '' : legacyTag,
        notes: isObj ? String(textOrPayload.notes || '').trim() : '',
        time: isObj ? textOrPayload.time || '' : '',
        kind: isObj ? textOrPayload.kind || 'task' : 'task',
        reminder: isObj ? Boolean(textOrPayload.reminder) : false,
        reminderMinutesBefore: isObj ? Number(textOrPayload.reminderMinutesBefore || 0) : 0,
        reminderFired: false,
        pushMessageId: null,
      };

      updateDay(dateKey, (day) => ({
        ...day,
        todos: [...day.todos, newTodo],
      }));
      return newTodo;
    },
    [updateDay]
  );

  const updateTodo = useCallback(
    (dateKey, todoId, patch) => {
      updateDay(dateKey, (day) => ({
        ...day,
        todos: day.todos.map((t) => (t.id === todoId ? { ...t, ...patch } : t)),
      }));
    },
    [updateDay]
  );

  const toggleTodo = useCallback(
    (dateKey, todoId) => {
      mutateState((prev) => {
        const current = getDayRecord(prev.days, dateKey);
        let delta = 0;
        const todos = current.todos.map((t) => {
          if (t.id === todoId) {
            delta = t.done ? -15 : 15;
            return { ...t, done: !t.done };
          }
          return t;
        });
        return {
          ...prev,
          points: Math.max(0, (prev.points || 0) + delta),
          days: { ...prev.days, [dateKey]: { ...current, todos } },
        };
      });
    },
    [mutateState]
  );

  const deleteTodo = useCallback(
    (dateKey, todoId) => {
      updateDay(dateKey, (day) => ({
        ...day,
        todos: day.todos.filter((t) => t.id !== todoId),
      }));
    },
    [updateDay]
  );

  const toggleHabit = useCallback(
    (dateKey, habitId) => {
      mutateState((prev) => {
        const current = getDayRecord(prev.days, dateKey);
        const wasDone = !!current.habitsDone?.[habitId];
        return {
          ...prev,
          points: Math.max(0, (prev.points || 0) + (wasDone ? -10 : 10)),
          days: {
            ...prev.days,
            [dateKey]: {
              ...current,
              habitsDone: { ...(current.habitsDone || {}), [habitId]: !wasDone },
            },
          },
        };
      });
    },
    [mutateState]
  );

  const addHabit = useCallback(
    (label, emoji = '✨') => {
      const trimmed = label.trim();
      if (!trimmed) return;
      mutateState((prev) => ({
        ...prev,
        habits: [...prev.habits, { id: `h_${Date.now()}`, label: trimmed, emoji }],
      }));
    },
    [mutateState]
  );

  const deleteHabit = useCallback(
    (habitId) => {
      mutateState((prev) => ({
        ...prev,
        habits: prev.habits.filter((h) => h.id !== habitId),
      }));
    },
    [mutateState]
  );

  const addGoal = useCallback(
    (title, category = 'Personal') => {
      const trimmed = title.trim();
      if (!trimmed) return;
      mutateState((prev) => ({
        ...prev,
        goals: [...prev.goals, { id: `g_${Date.now()}`, title: trimmed, category, progress: 0 }],
      }));
    },
    [mutateState]
  );

  const updateGoalProgress = useCallback(
    (goalId, progress) => {
      mutateState((prev) => ({
        ...prev,
        goals: prev.goals.map((g) =>
          g.id === goalId ? { ...g, progress: Math.max(0, Math.min(100, progress)) } : g
        ),
      }));
    },
    [mutateState]
  );

  const deleteGoal = useCallback(
    (goalId) => {
      mutateState((prev) => ({
        ...prev,
        goals: prev.goals.filter((g) => g.id !== goalId),
      }));
    },
    [mutateState]
  );

  const addContent = useCallback(
    (title, kind, note = '') => {
      const trimmed = title.trim();
      if (!trimmed) return;
      mutateState((prev) => ({
        ...prev,
        content: [{ id: `c_${Date.now()}`, title: trimmed, kind, status: 'todo', note }, ...prev.content],
      }));
    },
    [mutateState]
  );

  const cycleContentStatus = useCallback(
    (id) => {
      const order = ['todo', 'in_progress', 'done'];
      mutateState((prev) => ({
        ...prev,
        content: prev.content.map((c) => {
          if (c.id !== id) return c;
          const next = order[(order.indexOf(c.status) + 1) % order.length];
          return { ...c, status: next };
        }),
      }));
    },
    [mutateState]
  );

  const deleteContent = useCallback(
    (id) => {
      mutateState((prev) => ({ ...prev, content: prev.content.filter((c) => c.id !== id) }));
    },
    [mutateState]
  );

  const addTransaction = useCallback(
    (desc, amount, type, category = 'General', date, currency = 'USD', note = '') => {
      const num = parseFloat(amount);
      if (!desc.trim() || Number.isNaN(num) || num <= 0) return;
      const safeCurrency = CURRENCIES.includes(currency) ? currency : 'USD';
      mutateState((prev) => ({
        ...prev,
        transactions: [
          {
            id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            date: date || formatDateKey(new Date()),
            desc: desc.trim(),
            amount: num,
            type,
            category,
            currency: safeCurrency,
            note: String(note || '').trim(),
            createdAt: Date.now(),
          },
          ...prev.transactions,
        ],
      }));
    },
    [mutateState]
  );

  const deleteTransaction = useCallback(
    (id) => {
      mutateState((prev) => ({ ...prev, transactions: prev.transactions.filter((t) => t.id !== id) }));
    },
    [mutateState]
  );

  const updateMoneyBudget = useCallback(
    (currency, patch) => {
      if (!CURRENCIES.includes(currency)) return;
      mutateState((prev) => {
        const currentBudgets = prev.moneyBudgets || DEFAULT_MONEY_BUDGETS;
        const existing = currentBudgets[currency] || DEFAULT_MONEY_BUDGETS[currency];
        return {
          ...prev,
          moneyBudgets: {
            ...currentBudgets,
            [currency]: { ...existing, ...patch },
          },
        };
      });
    },
    [mutateState]
  );

  const updateMoneyPeriod = useCallback(
    (patch) => {
      mutateState((prev) => {
        const current = sanitizeMoneyPeriod(prev.moneyPeriod);
        const nextAccounts = { ...current.accounts };
        if (patch.accounts) {
          CURRENCIES.forEach((cur) => {
            if (!patch.accounts[cur]) return;
            const prevAcc = current.accounts[cur] || DEFAULT_CYCLE_ACCOUNTS[cur];
            const merged = { ...prevAcc, ...patch.accounts[cur] };
            const initialBalance = Math.max(0, Number(merged.initialBalance) || 0);
            const savings = Math.min(initialBalance, Math.max(0, Number(merged.savings) || 0));
            const spendBudget = Math.max(0, Number((initialBalance - savings).toFixed(2)));
            const initialDate = merged.initialDate || '';
            nextAccounts[cur] = {
              initialBalance,
              initialDate,
              savings,
              spendBudget,
            };
          });
        }
        return {
          ...prev,
          moneyPeriod: {
            ...current,
            ...patch,
            accounts: nextAccounts,
          },
        };
      });
    },
    [mutateState]
  );

  const resetMoneyPeriod = useCallback(
    (startDate, endDate, clearPeriodTransactions = false) => {
      mutateState((prev) => {
        const safeStart = startDate || formatDateKey(new Date());
        const safeEnd = endDate && endDate >= safeStart ? endDate : safeStart;
        const nextTransactions = clearPeriodTransactions
          ? (prev.transactions || []).filter((tr) => tr.date < safeStart || tr.date > safeEnd)
          : prev.transactions || [];
        return {
          ...prev,
          transactions: nextTransactions,
          moneyPeriod: {
            startDate: safeStart,
            endDate: safeEnd,
            accounts: {
              COP: { initialBalance: 0, initialDate: '', savings: 0, spendBudget: 0 },
              USD: { initialBalance: 0, initialDate: '', savings: 0, spendBudget: 0 },
              VES: { initialBalance: 0, initialDate: '', savings: 0, spendBudget: 0 },
            },
          },
        };
      });
    },
    [mutateState]
  );

  const updateReset = useCallback(
    (monthKey, patch) => {
      mutateState((prev) => {
        const existing = prev.resets?.[monthKey] || {
          wins: '',
          lessons: '',
          focus: '',
          checklist: {},
        };
        return {
          ...prev,
          resets: {
            ...prev.resets,
            [monthKey]: { ...existing, ...patch },
          },
        };
      });
    },
    [mutateState]
  );

  const updateMenstrualCycle = useCallback(
    (patch) => {
      mutateState((prev) => {
        const current = sanitizeMenstrualCycle(prev.menstrualCycle);
        const merged = {
          ...current,
          ...patch,
          reminders: patch.reminders
            ? { ...current.reminders, ...patch.reminders }
            : current.reminders,
          privacy: patch.privacy
            ? { ...current.privacy, ...patch.privacy }
            : current.privacy,
        };
        return {
          ...prev,
          menstrualCycle: sanitizeMenstrualCycle(merged),
        };
      });
    },
    [mutateState]
  );

  const togglePeriodDay = useCallback(
    (targetDateKey) => {
      if (!targetDateKey) return;
      mutateState((prev) => {
        const current = sanitizeMenstrualCycle(prev.menstrualCycle);
        const exists = current.periodDays.includes(targetDateKey);
        const nextPeriodDays = exists
          ? current.periodDays.filter((d) => d !== targetDateKey)
          : [...current.periodDays, targetDateKey].sort();
        const existingLog = current.dailyLogs[targetDateKey] || {};
        const nextDailyLogs = {
          ...current.dailyLogs,
          [targetDateKey]: {
            ...existingLog,
            flow: exists ? 'none' : existingLog.flow && existingLog.flow !== 'none' ? existingLog.flow : 'medium',
          },
        };
        const latestStart =
          nextPeriodDays.length > 0 && (!current.lastPeriodStart || targetDateKey > current.lastPeriodStart)
            ? targetDateKey
            : current.lastPeriodStart;
        return {
          ...prev,
          menstrualCycle: sanitizeMenstrualCycle({
            ...current,
            onboarded: true,
            lastPeriodStart: exists ? current.lastPeriodStart : latestStart,
            periodDays: nextPeriodDays,
            dailyLogs: nextDailyLogs,
          }),
        };
      });
    },
    [mutateState]
  );

  const logPeriodRange = useCallback(
    (startDateKey, lengthDays) => {
      if (!startDateKey) return;
      mutateState((prev) => {
        const current = sanitizeMenstrualCycle(prev.menstrualCycle);
        const len = Math.max(1, Math.min(10, Math.round(Number(lengthDays) || current.periodLength || 5)));
        const added = new Set(current.periodDays);
        const nextDailyLogs = { ...current.dailyLogs };
        for (let i = 0; i < len; i++) {
          const dKey = shiftDateKey(startDateKey, i);
          added.add(dKey);
          const prevLog = nextDailyLogs[dKey] || {};
          if (!prevLog.flow || prevLog.flow === 'none') {
            nextDailyLogs[dKey] = { ...prevLog, flow: i === 0 || i === 1 ? 'medium' : 'light' };
          }
        }
        return {
          ...prev,
          menstrualCycle: sanitizeMenstrualCycle({
            ...current,
            onboarded: true,
            lastPeriodStart: startDateKey,
            periodDays: [...added].sort(),
            dailyLogs: nextDailyLogs,
          }),
        };
      });
    },
    [mutateState]
  );

  const updateCycleDailyLog = useCallback(
    (targetDateKey, logPatch) => {
      if (!targetDateKey) return;
      mutateState((prev) => {
        const current = sanitizeMenstrualCycle(prev.menstrualCycle);
        const prevLog = current.dailyLogs[targetDateKey] || {
          flow: 'none',
          symptoms: [],
          moods: [],
          cervicalFluid: '',
          ovulationTest: '',
          sexActivity: '',
          contraceptive: '',
          sleepHours: null,
          waterGlasses: null,
          weightKg: null,
          bbt: null,
          note: '',
        };
        const nextLog = { ...prevLog, ...logPatch };
        let nextPeriodDays = [...current.periodDays];
        if (logPatch.flow !== undefined) {
          if (logPatch.flow && logPatch.flow !== 'none') {
            if (!nextPeriodDays.includes(targetDateKey)) {
              nextPeriodDays.push(targetDateKey);
              nextPeriodDays.sort();
            }
          } else {
            nextPeriodDays = nextPeriodDays.filter((d) => d !== targetDateKey);
          }
        }
        return {
          ...prev,
          menstrualCycle: sanitizeMenstrualCycle({
            ...current,
            onboarded: true,
            periodDays: nextPeriodDays,
            dailyLogs: {
              ...current.dailyLogs,
              [targetDateKey]: nextLog,
            },
          }),
        };
      });
    },
    [mutateState]
  );

  const addVisionItem = useCallback(
    (item) => {
      mutateState((prev) => ({
        ...prev,
        visionItems: [{ id: `v_${Date.now()}`, ...item }, ...prev.visionItems],
      }));
    },
    [mutateState]
  );

  const deleteVisionItem = useCallback(
    (id) => {
      mutateState((prev) => ({
        ...prev,
        visionItems: prev.visionItems.filter((v) => v.id !== id),
      }));
    },
    [mutateState]
  );

  const exportBackup = useCallback(() => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `snoopy-agenda-${formatDateKey(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [state]);

  const importBackup = useCallback(
    (jsonText) => {
      try {
        const parsed = JSON.parse(jsonText);
        if (parsed && typeof parsed === 'object') {
          mutateState((prev) => ({ ...prev, ...parsed }));
          return true;
        }
      } catch {
        return false;
      }
      return false;
    },
    [mutateState]
  );

  return {
    state,
    savePulse,
    syncStatus,
    pullFromCloud: forceCloudSync,
    updateSettings,
    updateDay,
    setPriority,
    togglePriority,
    addTodo,
    updateTodo,
    toggleTodo,
    deleteTodo,
    toggleHabit,
    addHabit,
    deleteHabit,
    addGoal,
    updateGoalProgress,
    deleteGoal,
    addContent,
    cycleContentStatus,
    deleteContent,
    addTransaction,
    deleteTransaction,
    updateMoneyBudget,
    updateMoneyPeriod,
    resetMoneyPeriod,
    updateReset,
    updateMenstrualCycle,
    togglePeriodDay,
    logPeriodRange,
    updateCycleDailyLog,
    addVisionItem,
    deleteVisionItem,
    exportBackup,
    importBackup,
  };
}
