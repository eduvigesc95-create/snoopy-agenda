import { useState, useEffect, useCallback, useRef } from 'react';

const STORAGE_KEY = 'snoopy_agenda_v1';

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

function createInitialState(defaultUserName = 'Snoopy Lover') {
  const today = new Date();
  const year = today.getFullYear();
  return {
    userName: defaultUserName || 'Snoopy Lover',
    lang: 'es',
    year,
    wordOfYear: 'depende de ti',
    companion: 'amor',
    skyMode: 'auto',
    points: 0,
    updatedAt: 0,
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
    transactions: [
      { id: 'm1', date: formatDateKey(today), desc: 'Fondo de ahorro inicial', amount: 150, type: 'income', category: 'Ahorro' },
      { id: 'm2', date: formatDateKey(today), desc: 'Café con leche y galleta', amount: 6.5, type: 'expense', category: 'Gustos' },
    ],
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
        sprite: 'painter',
      },
      {
        id: 'v3',
        title: 'Descanso reparador',
        note: 'Dormir bien y cuidar mi paz mental.',
        color: '#E9E5FF',
        sprite: 'moon',
      },
      {
        id: 'v4',
        title: 'Aventuras y metas cumplidas',
        note: 'Atreverme a soñar en grande este año.',
        color: '#E0F2FE',
        sprite: 'cape',
      },
    ],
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

export function useAgendaStore(accountId = 'guest', defaultUserName = 'Snoopy Lover', authToken = null) {
  const storageKey = accountId ? `${STORAGE_KEY}_${accountId}` : STORAGE_KEY;
  const isCloud = Boolean(authToken && accountId && accountId !== 'guest');

  const loadLocalForKey = useCallback((key, fallbackName) => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        return { ...createInitialState(fallbackName), ...parsed };
      }
    } catch {
      // ignore corrupted storage
    }
    return createInitialState(fallbackName);
  }, []);

  const [state, setState] = useState(() => loadLocalForKey(storageKey, defaultUserName));
  const [savePulse, setSavePulse] = useState(false);
  const [syncStatus, setSyncStatus] = useState(() => (isCloud ? 'syncing' : 'local'));

  const hydratedRef = useRef(!isCloud);
  const skipNextCloudPushRef = useRef(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  // Stamp updatedAt on every user-triggered state mutation
  const mutateState = useCallback((updater) => {
    setState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
      return { ...next, updatedAt: Date.now() };
    });
  }, []);

  // Reload local cache when switching accounts
  useEffect(() => {
    hydratedRef.current = !isCloud;
    skipNextCloudPushRef.current = true;
    setState(loadLocalForKey(storageKey, defaultUserName));
    setSyncStatus(isCloud ? 'syncing' : 'local');
  }, [storageKey, defaultUserName, isCloud, loadLocalForKey]);

  // Pull from cloud on login / account switch / tab refocus (cross-device sync!)
  const pullFromCloud = useCallback(async () => {
    if (!isCloud || !authToken) return;
    try {
      setSyncStatus('syncing');
      const res = await fetch('/api/agenda', {
        method: 'GET',
        headers: { Authorization: `Bearer ${authToken}` },
        cache: 'no-store',
      });
      if (!res.ok) {
        setSyncStatus('sync_error');
        hydratedRef.current = true;
        return;
      }
      const json = await res.json().catch(() => ({}));
      const cloudData = json?.data;

      if (cloudData && typeof cloudData === 'object') {
        const localUpdated = stateRef.current?.updatedAt || 0;
        const cloudUpdated = cloudData.updatedAt || 1;
        // Always hydrate from cloud on initial load OR whenever cloud has newer changes from another device
        if (!hydratedRef.current || cloudUpdated > localUpdated) {
          skipNextCloudPushRef.current = true;
          const merged = { ...createInitialState(defaultUserName), ...cloudData };
          setState(merged);
          try {
            localStorage.setItem(storageKey, JSON.stringify(merged));
          } catch {
            // ignore
          }
        }
        hydratedRef.current = true;
        setSyncStatus('cloud_synced');
      } else {
        // Brand-new cloud account: seed cloud with initial state immediately
        hydratedRef.current = true;
        const initial = { ...stateRef.current, updatedAt: Date.now() };
        skipNextCloudPushRef.current = true;
        setState(initial);
        await fetch('/api/agenda', {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${authToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ data: initial }),
        });
        setSyncStatus('cloud_synced');
      }
    } catch {
      hydratedRef.current = true;
      setSyncStatus('sync_error');
    }
  }, [authToken, defaultUserName, isCloud, storageKey]);

  useEffect(() => {
    if (!isCloud) return undefined;
    pullFromCloud();

    const onFocus = () => {
      if (document.visibilityState === 'visible') {
        pullFromCloud();
      }
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [isCloud, pullFromCloud]);

  // Persist to localStorage immediately + debounce sync to cloud DB
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
      setSavePulse(true);
      const pulseTimer = setTimeout(() => setSavePulse(false), 900);

      if (!isCloud || !authToken || !hydratedRef.current) {
        return () => clearTimeout(pulseTimer);
      }
      if (skipNextCloudPushRef.current) {
        skipNextCloudPushRef.current = false;
        return () => clearTimeout(pulseTimer);
      }

      setSyncStatus('syncing');
      const syncTimer = setTimeout(async () => {
        try {
          const res = await fetch('/api/agenda', {
            method: 'PUT',
            headers: {
              Authorization: `Bearer ${authToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ data: state }),
          });
          setSyncStatus(res.ok ? 'cloud_synced' : 'sync_error');
        } catch {
          setSyncStatus('sync_error');
        }
      }, 550);

      return () => {
        clearTimeout(pulseTimer);
        clearTimeout(syncTimer);
      };
    } catch {
      return undefined;
    }
  }, [state, storageKey, isCloud, authToken]);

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
    (desc, amount, type, category = 'General', date) => {
      const num = parseFloat(amount);
      if (!desc.trim() || Number.isNaN(num) || num <= 0) return;
      mutateState((prev) => ({
        ...prev,
        transactions: [
          {
            id: `m_${Date.now()}`,
            date: date || formatDateKey(new Date()),
            desc: desc.trim(),
            amount: num,
            type,
            category,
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
    pullFromCloud,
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
    updateReset,
    addVisionItem,
    deleteVisionItem,
    exportBackup,
    importBackup,
  };
}
