import { parseDateKey, shiftDateKey } from '../store/useAgendaStore';

export const CYCLE_MODES = [
  {
    id: 'track',
    emoji: '🌸',
    label: { es: 'Seguir mi ciclo', en: 'Track my cycle' },
    focus: { es: 'Control menstrual y bienestar general', en: 'Cycle control & overall wellness' },
    highlights: {
      es: 'Cuenta regresiva al período, alertas SPM, ventana fértil y patrones de síntomas.',
      en: 'Period countdown, PMS alerts, fertile window, and symptom patterns.',
    },
    accent: '#C42851',
    textColor: '#961A3B',
  },
  {
    id: 'conceive',
    emoji: '✨',
    label: { es: 'Quedar embarazada', en: 'Get pregnant' },
    focus: { es: 'Optimización de la concepción', en: 'Conception optimization' },
    highlights: {
      es: 'Probabilidad diaria de embarazo, tests de ovulación (LH), curva BBT y flujo cervical.',
      en: 'Daily pregnancy chance, LH ovulation tests, BBT curve, and cervical fluid.',
    },
    accent: '#0C7A70',
    textColor: '#0A5E57',
  },
  {
    id: 'pregnancy',
    emoji: '🤱',
    label: { es: 'Seguir mi embarazo', en: 'Track pregnancy' },
    focus: { es: 'Monitoreo gestacional semanal', en: 'Weekly gestational monitoring' },
    highlights: {
      es: 'Semanas y días, tamaño del bebé con frutas, control de peso y síntomas por trimestre.',
      en: 'Weeks & days counter, baby fruit size, weight tracking, and trimester symptoms.',
    },
    accent: '#7042D6',
    textColor: '#5225B3',
  },
  {
    id: 'perimenopause',
    emoji: '🌿',
    label: { es: 'Perimenopausia', en: 'Perimenopause' },
    focus: { es: 'Transición hormonal y síntomas', en: 'Hormonal transition & symptoms' },
    highlights: {
      es: 'Sofocos, sueño, estado de ánimo y monitoreo de ciclos irregulares.',
      en: 'Hot flashes, sleep shifts, mood tracking, and irregular cycle monitoring.',
    },
    accent: '#B45309',
    textColor: '#853D06',
  },
];

export const FLOW_LEVELS = [
  { id: 'none', emoji: '⚪', label: { es: 'Sin flujo', en: 'None' }, drops: 0 },
  { id: 'spotting', emoji: '🩸', label: { es: 'Manchado', en: 'Spotting' }, drops: 1 },
  { id: 'light', emoji: '🩸', label: { es: 'Ligero', en: 'Light' }, drops: 1 },
  { id: 'medium', emoji: '🩸', label: { es: 'Moderado', en: 'Medium' }, drops: 2 },
  { id: 'heavy', emoji: '🩸', label: { es: 'Abundante', en: 'Heavy' }, drops: 3 },
];

export const PHYSICAL_SYMPTOMS = [
  { id: 'cramps', emoji: '😣', label: { es: 'Cólicos', en: 'Cramps' } },
  { id: 'headache', emoji: '🤕', label: { es: 'Dolor de cabeza', en: 'Headache' } },
  { id: 'tender_breasts', emoji: '💗', label: { es: 'Sensibilidad mamaria', en: 'Tender breasts' } },
  { id: 'bloating', emoji: '🫧', label: { es: 'Hinchazón', en: 'Bloating' } },
  { id: 'fatigue', emoji: '😴', label: { es: 'Fatiga', en: 'Fatigue' } },
  { id: 'backache', emoji: '🦴', label: { es: 'Dolor lumbar', en: 'Backache' } },
  { id: 'acne', emoji: '✨', label: { es: 'Acné', en: 'Acne' } },
  { id: 'nausea', emoji: '🤢', label: { es: 'Náuseas', en: 'Nausea' } },
  { id: 'hot_flashes', emoji: '🔥', label: { es: 'Sofocos', en: 'Hot flashes' } },
  { id: 'night_sweats', emoji: '💦', label: { es: 'Sudor nocturno', en: 'Night sweats' } },
];

export const CYCLE_MOODS = [
  { id: 'calm', emoji: '😌', label: { es: 'Tranquila', en: 'Calm' } },
  { id: 'happy', emoji: '😊', label: { es: 'Feliz', en: 'Happy' } },
  { id: 'energetic', emoji: '⚡', label: { es: 'Con energía', en: 'Energetic' } },
  { id: 'sensitive', emoji: '🥺', label: { es: 'Sensible', en: 'Sensitive' } },
  { id: 'irritable', emoji: '😤', label: { es: 'Irritable', en: 'Irritable' } },
  { id: 'anxious', emoji: '😰', label: { es: 'Ansiosa', en: 'Anxious' } },
  { id: 'sad', emoji: '😢', label: { es: 'Triste', en: 'Sad' } },
  { id: 'tired', emoji: '🥱', label: { es: 'Cansada', en: 'Tired' } },
];

export const CERVICAL_FLUID_OPTIONS = [
  { id: 'dry', emoji: '🌵', label: { es: 'Seco', en: 'Dry' } },
  { id: 'sticky', emoji: '🍯', label: { es: 'Pegajoso', en: 'Sticky' } },
  { id: 'creamy', emoji: '🥛', label: { es: 'Cremoso', en: 'Creamy' } },
  { id: 'watery', emoji: '💧', label: { es: 'Acuoso', en: 'Watery' } },
  { id: 'eggwhite', emoji: '🥚', label: { es: 'Clara de huevo (fértil)', en: 'Egg white (fertile)' } },
];

export const OVULATION_TEST_OPTIONS = [
  { id: '', emoji: '➖', label: { es: 'Sin test', en: 'Not taken' } },
  { id: 'negative', emoji: '⚪', label: { es: 'LH Negativo', en: 'LH Negative' } },
  { id: 'positive', emoji: '🩵', label: { es: 'LH Positivo', en: 'LH Positive' } },
  { id: 'peak', emoji: '🌟', label: { es: 'Pico de LH', en: 'LH Peak' } },
];

export const SEX_ACTIVITY_OPTIONS = [
  { id: '', emoji: '➖', label: { es: 'Sin registro', en: 'None' } },
  { id: 'protected', emoji: '🛡️', label: { es: 'Protegida', en: 'Protected' } },
  { id: 'unprotected', emoji: '❤️', label: { es: 'Sin protección', en: 'Unprotected' } },
  { id: 'high_drive', emoji: '🔥', label: { es: 'Deseo alto', en: 'High sex drive' } },
];

export const CONTRACEPTIVE_OPTIONS = [
  { id: '', emoji: '➖', label: { es: 'Ninguno', en: 'None' } },
  { id: 'pill', emoji: '💊', label: { es: 'Píldora', en: 'Pill' } },
  { id: 'ring', emoji: '⭕', label: { es: 'Anillo vaginal', en: 'Vaginal ring' } },
  { id: 'patch', emoji: '🩹', label: { es: 'Parche', en: 'Patch' } },
  { id: 'injection', emoji: '💉', label: { es: 'Inyección', en: 'Injection' } },
  { id: 'iud', emoji: '🩺', label: { es: 'DIU / Implante', en: 'IUD / Implant' } },
];

export const PHASE_DETAILS = {
  menstrual: {
    id: 'menstrual',
    color: '#C42851',
    textColor: '#961A3B',
    softBg: '#FDF0F3',
    title: { es: 'Fase Menstrual', en: 'Menstrual Phase' },
    hormones: {
      es: 'Estrógeno y progesterona están en sus niveles más bajos mientras se renueva el endometrio.',
      en: 'Estrogen and progesterone are at their lowest while the uterine lining sheds.',
    },
    tip: {
      es: 'Prioriza descanso, calor local si hay cólicos, alimentos ricos en hierro e hidratación tibia.',
      en: 'Prioritize rest, warm compresses for cramps, iron-rich foods, and warm hydration.',
    },
  },
  follicular: {
    id: 'follicular',
    color: '#2B64BA',
    textColor: '#1B468A',
    softBg: '#EFF5FD',
    title: { es: 'Fase Folicular', en: 'Follicular Phase' },
    hormones: {
      es: 'La FSH estimula los folículos y el estrógeno comienza a subir de forma constante.',
      en: 'FSH stimulates follicles and estrogen rises steadily.',
    },
    tip: {
      es: 'Sube tu energía, claridad mental y resistencia física: excelente momento para nuevos proyectos.',
      en: 'Energy, focus, and stamina climb: a great window for fresh goals and active workouts.',
    },
  },
  ovulatory: {
    id: 'ovulatory',
    color: '#0C7A70',
    textColor: '#0A5E57',
    softBg: '#ECF9F7',
    title: { es: 'Fase Ovulatoria · Ventana Fértil', en: 'Ovulatory Phase · Fertile Window' },
    hormones: {
      es: 'Pico de estrógeno y hormona luteinizante (LH) que desencadena la liberación del óvulo.',
      en: 'Peak estrogen and luteinizing hormone (LH) trigger egg release.',
    },
    tip: {
      es: 'Máxima fertilidad y vitalidad social. Observa flujo cervical elástico o registra test de LH.',
      en: 'Peak fertility and social energy. Track stretchy cervical fluid or log an LH test.',
    },
  },
  luteal: {
    id: 'luteal',
    color: '#7042D6',
    textColor: '#5225B3',
    softBg: '#F4F0FE',
    title: { es: 'Fase Lútea', en: 'Luteal Phase' },
    hormones: {
      es: 'Predomina la progesterona para preparar el cuerpo; al final de esta fase puede bajar y aparecer SPM.',
      en: 'Progesterone dominates to prepare the body; late drop can trigger PMS symptoms.',
    },
    tip: {
      es: 'Cuida tus horas de sueño, reduce exceso de sal/cafeína si notas hinchazón y anota tus síntomas.',
      en: 'Protect your sleep, ease up on excess salt/caffeine if bloated, and log symptoms.',
    },
  },
  unknown: {
    id: 'unknown',
    color: '#C42851',
    textColor: '#961A3B',
    softBg: '#FDF0F3',
    title: { es: 'Calibrando tu ciclo', en: 'Calibrating your cycle' },
    hormones: {
      es: 'Aún no has registrado una fecha de inicio de período. Marca un día en el calendario o configura tu último período.',
      en: 'No period start date logged yet. Tap a day on the calendar or enter your last period.',
    },
    tip: {
      es: 'Cada registro diario calibra automáticamente tus futuras predicciones.',
      en: 'Every daily log automatically calibrates your future predictions.',
    },
  },
};

// Weekly baby size fruit comparison for Pregnancy Mode (weeks 4 to 40)
const BABY_SIZE_BY_WEEK = [
  { minW: 4, emoji: '🌱', es: 'Semilla de amapola (~2 mm)', en: 'Poppy seed (~2 mm)' },
  { minW: 6, emoji: '🫐', es: 'Arándano pequeño (~6 mm)', en: 'Tiny blueberry (~6 mm)' },
  { minW: 8, emoji: '🫐', es: 'Frambuesa (~1.6 cm)', en: 'Raspberry (~1.6 cm)' },
  { minW: 10, emoji: '🍓', es: 'Fresa (~3.1 cm)', en: 'Strawberry (~3.1 cm)' },
  { minW: 12, emoji: '🍋', es: 'Lima (~5.4 cm)', en: 'Lime (~5.4 cm)' },
  { minW: 14, emoji: '🍋', es: 'Limón amarillo (~8.7 cm)', en: 'Lemon (~8.7 cm)' },
  { minW: 16, emoji: '🥑', es: 'Aguacate (~11.6 cm)', en: 'Avocado (~11.6 cm)' },
  { minW: 18, emoji: '🫑', es: 'Pimentón dulce (~14.2 cm)', en: 'Bell pepper (~14.2 cm)' },
  { minW: 20, emoji: '🍌', es: 'Banana (~25 cm)', en: 'Banana (~25 cm)' },
  { minW: 22, emoji: '🥭', es: 'Mango (~28 cm)', en: 'Mango (~28 cm)' },
  { minW: 24, emoji: '🌽', es: 'Mazorca de maíz (~30 cm)', en: 'Ear of corn (~30 cm)' },
  { minW: 27, emoji: '🥦', es: 'Coliflor (~36 cm)', en: 'Cauliflower (~36 cm)' },
  { minW: 30, emoji: '🥥', es: 'Coco grande (~40 cm)', en: 'Large coconut (~40 cm)' },
  { minW: 33, emoji: '🍍', es: 'Piña (~43 cm)', en: 'Pineapple (~43 cm)' },
  { minW: 36, emoji: '🍈', es: 'Melón (~47 cm)', en: 'Honeydew melon (~47 cm)' },
  { minW: 39, emoji: '🍉', es: 'Sandía pequeña (~50 cm)', en: 'Mini watermelon (~50 cm)' },
];

export function diffDays(startKey, endKey) {
  if (!startKey || !endKey) return 0;
  const a = parseDateKey(startKey);
  const b = parseDateKey(endKey);
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

/**
 * Group individual confirmed bleeding days into contiguous periods.
 * Allows a 1-day spotting/pause gap within the same menstrual bleed.
 */
export function groupPeriodDays(periodDays = []) {
  const sorted = [...new Set(periodDays.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)))].sort();
  if (sorted.length === 0) return [];

  const groups = [];
  let curStart = sorted[0];
  let curEnd = sorted[0];

  for (let i = 1; i < sorted.length; i++) {
    const gap = diffDays(curEnd, sorted[i]);
    if (gap <= 2) {
      curEnd = sorted[i];
    } else {
      groups.push({
        start: curStart,
        end: curEnd,
        length: diffDays(curStart, curEnd) + 1,
      });
      curStart = sorted[i];
      curEnd = sorted[i];
    }
  }
  groups.push({
    start: curStart,
    end: curEnd,
    length: diffDays(curStart, curEnd) + 1,
  });

  return groups;
}

export function getBabySizeForWeek(weeks, lang = 'es') {
  let chosen = BABY_SIZE_BY_WEEK[0];
  for (const item of BABY_SIZE_BY_WEEK) {
    if (weeks >= item.minW) chosen = item;
  }
  return { emoji: chosen.emoji, text: chosen[lang] || chosen.es };
}

/**
 * Core Flo-style predictive engine:
 * - Groups real bleeding days + initial lastPeriodStart baseline
 * - Dynamically recalibrates average cycle length & bleeding length from real history
 * - Projects confirmed periods (solid), predicted periods (dashed), fertile windows (turquoise),
 *   and estimated ovulation days (dashed turquoise circle) across past & next 12 months
 * - Detects recurring symptom patterns before/during periods & computes BBT curve
 */
export function computeCycleAnalytics(cycle, todayKey) {
  const safe = cycle || {};
  const mode = safe.mode || 'track';
  const configuredCycleLen = Math.max(21, Math.min(45, Number(safe.cycleLength) || 28));
  const configuredPeriodLen = Math.max(2, Math.min(10, Number(safe.periodLength) || 5));

  const confirmedPeriodSet = new Set(
    (safe.periodDays || []).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
  );
  // Also ensure any day with explicit non-empty bleeding flow in dailyLogs counts as confirmed period
  const dailyLogs = safe.dailyLogs && typeof safe.dailyLogs === 'object' ? safe.dailyLogs : {};
  Object.entries(dailyLogs).forEach(([dKey, log]) => {
    if (log && log.flow && log.flow !== 'none' && /^\d{4}-\d{2}-\d{2}$/.test(dKey)) {
      confirmedPeriodSet.add(dKey);
    }
  });

  const confirmedPeriods = groupPeriodDays([...confirmedPeriodSet]);

  // Calculate dynamic cycle intervals from recorded periods
  const cycleIntervals = [];
  for (let i = 1; i < confirmedPeriods.length; i++) {
    const len = diffDays(confirmedPeriods[i - 1].start, confirmedPeriods[i].start);
    if (len >= 15 && len <= 90) {
      cycleIntervals.push({
        start: confirmedPeriods[i - 1].start,
        end: shiftDateKey(confirmedPeriods[i].start, -1),
        cycleLength: len,
        periodLength: confirmedPeriods[i - 1].length,
      });
    }
  }

  // Dynamic recalibration: if >= 2 recorded periods exist, use recent real average
  const recentIntervals = cycleIntervals.slice(-6);
  const effectiveCycleLength =
    recentIntervals.length > 0
      ? Math.round(
          recentIntervals.reduce((sum, item) => sum + item.cycleLength, 0) / recentIntervals.length
        )
      : configuredCycleLen;

  const recentPeriodLens = confirmedPeriods.slice(-6).map((p) => p.length);
  const effectivePeriodLength =
    recentPeriodLens.length > 0
      ? Math.max(
          2,
          Math.min(
            10,
            Math.round(recentPeriodLens.reduce((s, n) => s + n, 0) / recentPeriodLens.length)
          )
        )
      : configuredPeriodLen;

  // Regularity detection
  let regularity = 'calibrating';
  let cycleVariation = 0;
  if (recentIntervals.length >= 2) {
    const lens = recentIntervals.map((c) => c.cycleLength);
    cycleVariation = Math.max(...lens) - Math.min(...lens);
    regularity = cycleVariation <= 3 ? 'regular' : cycleVariation <= 7 ? 'mild' : 'irregular';
  } else if (confirmedPeriods.length === 1 || safe.lastPeriodStart) {
    regularity = 'baseline';
  }

  // Determine anchor period start: ALWAYS trust the true start date of the latest confirmed period
  // (only fall back to configured lastPeriodStart when no bleeding days are confirmed yet).
  const latestConfirmedStart =
    confirmedPeriods.length > 0 ? confirmedPeriods[confirmedPeriods.length - 1].start : '';
  const anchorStart = latestConfirmedStart || safe.lastPeriodStart || '';

  const predictedPeriodSet = new Set();
  const fertileWindowSet = new Set();
  const ovulationDaySet = new Set();
  const upcomingEvents = [];

  if (anchorStart && mode !== 'pregnancy') {
    // Check if user logged a positive/peak LH test in the current cycle to fine-tune ovulation!
    let lhShiftOvulation = null;
    const daysSinceAnchor = diffDays(anchorStart, todayKey);
    if (daysSinceAnchor >= 0 && daysSinceAnchor <= effectiveCycleLength + 10) {
      for (let offset = 6; offset <= Math.min(effectiveCycleLength, daysSinceAnchor + 2); offset++) {
        const dKey = shiftDateKey(anchorStart, offset);
        const log = dailyLogs[dKey];
        if (log?.ovulationTest === 'peak' || log?.ovulationTest === 'positive') {
          lhShiftOvulation = shiftDateKey(dKey, 1);
        }
      }
    }

    // Build baseline period days for anchorStart if user set lastPeriodStart without tapping individual days
    if (confirmedPeriods.length === 0) {
      for (let d = 0; d < effectivePeriodLength; d++) {
        predictedPeriodSet.add(shiftDateKey(anchorStart, d));
      }
    }

    // Project 1 cycle back and 13 cycles forward (~1 year) for annual calendar recalibration
    for (let c = 0; c <= 13; c++) {
      const cycleStart = shiftDateKey(anchorStart, c * effectiveCycleLength);
      const nextStart = shiftDateKey(anchorStart, (c + 1) * effectiveCycleLength);
      const lutealLen = Math.min(14, Math.max(10, Math.round(effectiveCycleLength * 0.48)));
      const ovDay =
        c === 0 && lhShiftOvulation
          ? lhShiftOvulation
          : shiftDateKey(nextStart, -lutealLen);

      ovulationDaySet.add(ovDay);
      for (let f = -5; f <= 0; f++) {
        const fKey = shiftDateKey(ovDay, f);
        if (!confirmedPeriodSet.has(fKey)) {
          fertileWindowSet.add(fKey);
        }
      }

      if (c >= 1) {
        for (let p = 0; p < effectivePeriodLength; p++) {
          const pKey = shiftDateKey(cycleStart, p);
          if (!confirmedPeriodSet.has(pKey)) {
            predictedPeriodSet.add(pKey);
          }
        }
        upcomingEvents.push({
          cycleNumber: c,
          periodStart: cycleStart,
          periodEnd: shiftDateKey(cycleStart, effectivePeriodLength - 1),
          fertileStart: shiftDateKey(ovDay, -5),
          ovulationDay: ovDay,
        });
      }
    }
  }

  // Compute Today's live cycle status
  let cycleDay = null;
  let daysUntilNextPeriod = null;
  let daysUntilOvulation = null;
  let nextPeriodDate = '';
  let nextOvulationDate = '';
  let phase = 'unknown';
  let pregnancyChance = 'low';
  let isPmsWindow = false;
  let isLate = false;
  let lateDays = 0;

  const isPeriodToday = confirmedPeriodSet.has(todayKey);
  const isPredictedPeriodToday = predictedPeriodSet.has(todayKey);
  const isFertileToday = fertileWindowSet.has(todayKey);
  const isOvulationToday = ovulationDaySet.has(todayKey);

  if (anchorStart && mode !== 'pregnancy') {
    const rawDiff = diffDays(anchorStart, todayKey);
    if (rawDiff >= 0) {
      cycleDay = rawDiff + 1;
      const expectedNext = shiftDateKey(anchorStart, effectiveCycleLength);
      const daysToExpected = diffDays(todayKey, expectedNext);

      if (daysToExpected < 0 && !isPeriodToday) {
        isLate = true;
        lateDays = Math.abs(daysToExpected);
        daysUntilNextPeriod = daysToExpected;
        nextPeriodDate = expectedNext;
      } else {
        // Find next predicted period start >= today
        const nextEv = upcomingEvents.find((ev) => ev.periodStart >= todayKey);
        nextPeriodDate = nextEv ? nextEv.periodStart : expectedNext;
        daysUntilNextPeriod = diffDays(todayKey, nextPeriodDate);
      }

      // Find nearest upcoming ovulation day >= today
      const sortedOvs = [...ovulationDaySet].sort();
      nextOvulationDate = sortedOvs.find((d) => d >= todayKey) || '';
      daysUntilOvulation = nextOvulationDate ? diffDays(todayKey, nextOvulationDate) : null;

      // Determine active biological phase
      if (isPeriodToday || (cycleDay <= effectivePeriodLength && !isLate)) {
        phase = 'menstrual';
      } else if (isOvulationToday || isFertileToday) {
        phase = 'ovulatory';
      } else if (daysUntilOvulation !== null && daysUntilOvulation > 0 && cycleDay < effectiveCycleLength - 13) {
        phase = 'follicular';
      } else {
        phase = 'luteal';
      }

      isPmsWindow =
        !isPeriodToday &&
        daysUntilNextPeriod !== null &&
        daysUntilNextPeriod >= 1 &&
        daysUntilNextPeriod <= 5;

      // Daily pregnancy probability (Baja / Media / Alta)
      if (isOvulationToday || (daysUntilOvulation !== null && daysUntilOvulation >= 0 && daysUntilOvulation <= 2)) {
        pregnancyChance = 'high';
      } else if (isFertileToday) {
        pregnancyChance = 'medium';
      } else {
        pregnancyChance = 'low';
      }
    } else {
      // Anchor date is in the future: show clean countdown to that planned start date
      nextPeriodDate = anchorStart;
      daysUntilNextPeriod = Math.abs(rawDiff);
      phase = 'unknown';
      pregnancyChance = 'low';
    }
  }

  // Pregnancy gestational counter (when mode === 'pregnancy')
  let pregnancyInfo = null;
  if (mode === 'pregnancy') {
    const lmp = safe.dueDate
      ? shiftDateKey(safe.dueDate, -280)
      : anchorStart || shiftDateKey(todayKey, -56);
    const gestDaysTotal = Math.max(0, Math.min(294, diffDays(lmp, todayKey)));
    const weeks = Math.floor(gestDaysTotal / 7);
    const days = gestDaysTotal % 7;
    const dueDate = safe.dueDate || shiftDateKey(lmp, 280);
    const daysRemaining = Math.max(0, diffDays(todayKey, dueDate));
    const trimester = weeks < 13 ? 1 : weeks < 28 ? 2 : 3;
    const progressPct = Math.min(100, Math.round((gestDaysTotal / 280) * 100));
    pregnancyInfo = {
      lmp,
      dueDate,
      weeks,
      days,
      trimester,
      daysRemaining,
      progressPct,
    };
  }

  // Symptom & PMS Pattern Detection
  const symptomCounts = {};
  const pmsSymptomCounts = {};
  const periodStarts = confirmedPeriods.map((p) => p.start);

  Object.entries(dailyLogs).forEach(([dKey, log]) => {
    if (!log || !Array.isArray(log.symptoms)) return;
    const isNearPeriodStart = periodStarts.some((ps) => {
      const gap = diffDays(dKey, ps);
      return gap >= 0 && gap <= 5;
    });
    log.symptoms.forEach((symId) => {
      symptomCounts[symId] = (symptomCounts[symId] || 0) + 1;
      if (isNearPeriodStart) {
        pmsSymptomCounts[symId] = (pmsSymptomCounts[symId] || 0) + 1;
      }
    });
  });

  const topSymptoms = Object.entries(symptomCounts)
    .map(([id, count]) => ({
      id,
      count,
      pmsCount: pmsSymptomCounts[id] || 0,
      meta: PHYSICAL_SYMPTOMS.find((s) => s.id === id) || { id, emoji: '✨', label: { es: id, en: id } },
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  // BBT Temperature curve (sorted last 21 entries)
  const bbtSeries = Object.entries(dailyLogs)
    .filter(([, log]) => log && Number(log.bbt) >= 34 && Number(log.bbt) <= 42)
    .map(([date, log]) => ({
      date,
      bbt: Number(log.bbt),
      isOvulation: ovulationDaySet.has(date),
      isFertile: fertileWindowSet.has(date),
    }))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-21);

  return {
    mode,
    anchorStart,
    effectiveCycleLength,
    effectivePeriodLength,
    regularity,
    cycleVariation,
    confirmedPeriods,
    cycleIntervals,
    confirmedPeriodSet,
    predictedPeriodSet,
    fertileWindowSet,
    ovulationDaySet,
    upcomingEvents,
    todayStatus: {
      cycleDay,
      daysUntilNextPeriod,
      daysUntilOvulation,
      nextPeriodDate,
      nextOvulationDate,
      phase,
      pregnancyChance,
      isPeriodToday,
      isPredictedPeriodToday,
      isFertileToday,
      isOvulationToday,
      isPmsWindow,
      isLate,
      lateDays,
    },
    pregnancyInfo,
    topSymptoms,
    bbtSeries,
  };
}

/**
 * Generates a clean, printable Medical PDF Report (respecting Anonymous Mode).
 */
export function openPrintableMedicalReport({ analytics, cycle, userName, lang = 'es' }) {
  const isEs = lang === 'es';
  const anonymous = Boolean(cycle?.privacy?.anonymousMode);
  const patientLabel = anonymous
    ? isEs
      ? 'Paciente Anónimo (Modo Privado activo)'
      : 'Anonymous Patient (Anonymous Mode active)'
    : userName || 'Snoopy Agenda';

  const modeObj = CYCLE_MODES.find((m) => m.id === analytics.mode) || CYCLE_MODES[0];
  const regMap = {
    regular: isEs ? 'Regular (variación ≤ 3 días)' : 'Regular (≤ 3 days variation)',
    mild: isEs ? 'Variación leve (4–7 días)' : 'Mild variation (4–7 days)',
    irregular: isEs ? 'Irregular (> 7 días)' : 'Irregular (> 7 days)',
    baseline: isEs ? 'En calibración inicial' : 'Initial baseline',
    calibrating: isEs ? 'Sin suficientes registros' : 'Needs more logged cycles',
  };

  const rowsPeriods = analytics.confirmedPeriods
    .slice(-8)
    .reverse()
    .map(
      (p) =>
        `<tr><td>${p.start}</td><td>${p.end}</td><td><strong>${p.length} ${isEs ? 'días' : 'days'}</strong></td></tr>`
    )
    .join('');

  const rowsSymptoms = analytics.topSymptoms
    .map(
      (s) =>
        `<tr><td>${s.meta.emoji} ${s.meta.label[lang]}</td><td>${s.count}</td><td>${s.pmsCount}</td></tr>`
    )
    .join('');

  const safePatientLabel = String(patientLabel || 'Snoopy Agenda')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const html = `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8" />
  <title>${isEs ? 'Informe Médico de Ciclo Menstrual' : 'Menstrual Cycle Medical Report'}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #241b29; padding: 32px; max-width: 780px; margin: 0 auto; }
    h1 { color: #b82260; margin: 0 0 4px; font-size: 24px; }
    .sub { color: #615068; margin: 0 0 22px; font-size: 13px; }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 22px; }
    .card { border: 1px solid #e6d7e0; border-radius: 12px; padding: 12px 14px; background: #fff9fc; }
    .card span { display: block; font-size: 11px; color: #6b5564; text-transform: uppercase; letter-spacing: 0.04em; }
    .card strong { display: block; font-size: 20px; margin-top: 4px; color: #241b29; }
    h2 { font-size: 15px; color: #8f1749; margin: 22px 0 8px; border-bottom: 1px solid #eddce6; padding-bottom: 5px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th { text-align: left; background: #b82260; color: #fff; padding: 8px 10px; }
    td { padding: 8px 10px; border-bottom: 1px solid #f0e3ea; }
    .footer { margin-top: 28px; font-size: 11px; color: #756270; border-top: 1px dashed #dfcbd7; padding-top: 10px; }
    @media print { .no-print { display: none; } body { padding: 14px; } }
  </style>
</head>
<body>
  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
    <div>
      <h1>${isEs ? 'Informe Médico de Ciclo Menstrual' : 'Menstrual Cycle Medical Report'}</h1>
      <p class="sub">${isEs ? 'Paciente' : 'Patient'}: <strong>${safePatientLabel}</strong> · ${isEs ? 'Modo' : 'Mode'}: ${modeObj.label[lang]}</p>
    </div>
    <button class="no-print" onclick="window.print()" style="background:#b82260;color:#fff;border:none;padding:9px 16px;border-radius:999px;font-weight:700;cursor:pointer;">
      ${isEs ? 'Imprimir / Guardar PDF' : 'Print / Save PDF'}
    </button>
  </div>

  <div class="grid">
    <div class="card">
      <span>${isEs ? 'Duración promedio del ciclo' : 'Average cycle length'}</span>
      <strong>${analytics.effectiveCycleLength} ${isEs ? 'días' : 'days'}</strong>
    </div>
    <div class="card">
      <span>${isEs ? 'Duración promedio del sangrado' : 'Average period length'}</span>
      <strong>${analytics.effectivePeriodLength} ${isEs ? 'días' : 'days'}</strong>
    </div>
    <div class="card">
      <span>${isEs ? 'Regularidad' : 'Regularity'}</span>
      <strong style="font-size:15px;">${regMap[analytics.regularity]}</strong>
    </div>
  </div>

  <h2>${isEs ? 'Historial de últimos períodos confirmados' : 'Recent Confirmed Periods'}</h2>
  <table>
    <thead>
      <tr>
        <th>${isEs ? 'Inicio' : 'Start'}</th>
        <th>${isEs ? 'Fin' : 'End'}</th>
        <th>${isEs ? 'Duración' : 'Length'}</th>
      </tr>
    </thead>
    <tbody>
      ${
        rowsPeriods ||
        `<tr><td colspan="3">${isEs ? 'Sin períodos confirmados registrados aún.' : 'No confirmed periods logged yet.'}</td></tr>`
      }
    </tbody>
  </table>

  <h2>${isEs ? 'Síntomas más frecuentes y patrón premenstrual' : 'Most Frequent & Premenstrual Symptoms'}</h2>
  <table>
    <thead>
      <tr>
        <th>${isEs ? 'Síntoma' : 'Symptom'}</th>
        <th>${isEs ? 'Total registros' : 'Total logs'}</th>
        <th>${isEs ? 'En ventana premenstrual (≤5d)' : 'In PMS window (≤5d)'}</th>
      </tr>
    </thead>
    <tbody>
      ${
        rowsSymptoms ||
        `<tr><td colspan="3">${isEs ? 'Sin síntomas registrados aún.' : 'No symptoms logged yet.'}</td></tr>`
      }
    </tbody>
  </table>

  <p class="footer">
    ${
      isEs
        ? 'Este informe es un resumen informativo basado en autorregistros personales para apoyar tu consulta médica. No sustituye el diagnóstico profesional.'
        : 'This report summarizes personal self-tracked records to support your medical visit. It does not replace professional medical advice.'
    }
  </p>
</body>
</html>`;

  const w = window.open('', '_blank', 'width=860,height=720');
  if (w) {
    w.document.open();
    w.document.write(html);
    w.document.close();
    return;
  }
  // Fallback when popup blockers prevent opening a new window (common on mobile PWAs)
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `informe-ciclo-menstrual.html`;
  a.click();
  URL.revokeObjectURL(url);
}
