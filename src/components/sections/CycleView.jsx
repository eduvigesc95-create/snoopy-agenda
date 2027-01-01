import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Droplets,
  Plus,
  Calendar as CalendarIcon,
  BarChart3,
  Sparkles,
  Heart,
  ChevronLeft,
  ChevronRight,
  Shield,
  Lock,
  Unlock,
  FileText,
  Bell,
  Users,
  Copy,
  Check,
  SlidersHorizontal,
  Stethoscope,
  Thermometer,
  X,
  EyeOff,
  Baby,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';
import { parseDateKey } from '../../store/useAgendaStore';
import {
  CYCLE_MODES,
  FLOW_LEVELS,
  PHYSICAL_SYMPTOMS,
  CYCLE_MOODS,
  CERVICAL_FLUID_OPTIONS,
  OVULATION_TEST_OPTIONS,
  SEX_ACTIVITY_OPTIONS,
  CONTRACEPTIVE_OPTIONS,
  PHASE_DETAILS,
  computeCycleAnalytics,
  getBabySizeForWeek,
  openPrintableMedicalReport,
} from '../../utils/cycleEngine';
import { SPRITES } from '../../assets/sprites';
import {
  SPRING_SNAPPY,
  SPRING_GENTLE,
} from '../ui/motionTokens';
import {
  SpringButton,
  SpringSwitch,
  SpringTabs,
  SpringAccordion,
  SpringModal,
} from '../ui/AnimateUI';

const EMPTY_CYCLE = {};

/* ===================== ANIMATED FLO CYCLE RING (SVG + MOTION) ===================== */
function CycleHeroRing({ analytics, isEs, onLogPeriodToday, onToggleTodayPeriod, onOpenQuickLog, todayKey }) {
  const { mode, todayStatus, effectiveCycleLength, effectivePeriodLength, pregnancyInfo } = analytics;
  const phaseInfo = PHASE_DETAILS[todayStatus.phase] || PHASE_DETAILS.unknown;

  // Ring progress calculation
  let ringPct = 15;
  let ringColor = phaseInfo.color;
  let ringTextColor = phaseInfo.textColor || '#961A3B';
  let ringSoftBg = phaseInfo.softBg || '#FDF0F3';
  let mainTitle = '';
  let mainSubtitle = '';
  let badgeText = '';

  if (mode === 'pregnancy' && pregnancyInfo) {
    const baby = getBabySizeForWeek(pregnancyInfo.weeks, isEs ? 'es' : 'en');
    ringPct = Math.max(4, pregnancyInfo.progressPct);
    ringColor = '#7042D6';
    ringTextColor = '#5225B3';
    ringSoftBg = '#F4F0FE';
    mainTitle = isEs
      ? `${pregnancyInfo.weeks} sem · ${pregnancyInfo.days} d`
      : `${pregnancyInfo.weeks}w · ${pregnancyInfo.days}d`;
    mainSubtitle = `${baby.emoji} ${baby.text}`;
    badgeText = isEs
      ? `Trimestre ${pregnancyInfo.trimester} · Faltan ${pregnancyInfo.daysRemaining} días`
      : `Trimester ${pregnancyInfo.trimester} · ${pregnancyInfo.daysRemaining} days left`;
  } else if (!analytics.anchorStart) {
    ringPct = 12;
    ringColor = '#C42851';
    ringTextColor = '#961A3B';
    ringSoftBg = '#FDF0F3';
    mainTitle = isEs ? 'Listo para empezar' : 'Ready to start';
    mainSubtitle = isEs ? 'Registra tu último período o toca +' : 'Log your last period or tap +';
    badgeText = isEs ? 'Calibración automática' : 'Auto-calibration';
  } else if (todayStatus.isPeriodToday) {
    const periodDayNum = Math.min(effectivePeriodLength, todayStatus.cycleDay || 1);
    ringPct = Math.min(100, Math.round((periodDayNum / effectivePeriodLength) * 100));
    ringColor = '#C42851';
    ringTextColor = '#961A3B';
    ringSoftBg = '#FDF0F3';
    mainTitle = isEs ? `Período · Día ${periodDayNum}` : `Period · Day ${periodDayNum}`;
    mainSubtitle = isEs
      ? `Día ${todayStatus.cycleDay} del ciclo · Sangrado confirmado`
      : `Cycle day ${todayStatus.cycleDay} · Confirmed bleeding`;
    badgeText = isEs ? 'Fase Menstrual' : 'Menstrual Phase';
  } else if (todayStatus.isLate) {
    ringPct = 100;
    ringColor = '#B45309';
    ringTextColor = '#853D06';
    ringSoftBg = '#FEF5E7';
    mainTitle = isEs
      ? `Retraso de ${todayStatus.lateDays} ${todayStatus.lateDays === 1 ? 'día' : 'días'}`
      : `${todayStatus.lateDays} ${todayStatus.lateDays === 1 ? 'day' : 'days'} late`;
    mainSubtitle = isEs
      ? `Día ${todayStatus.cycleDay} del ciclo`
      : `Cycle day ${todayStatus.cycleDay}`;
    badgeText = isEs ? '¿Ya llegó tu período?' : 'Did your period start?';
  } else if (todayStatus.isOvulationToday) {
    ringPct = Math.min(100, Math.round(((todayStatus.cycleDay || 14) / effectiveCycleLength) * 100));
    ringColor = '#0C7A70';
    ringTextColor = '#0A5E57';
    ringSoftBg = '#ECF9F7';
    mainTitle = isEs ? 'Día de Ovulación' : 'Ovulation Day';
    mainSubtitle = isEs
      ? `Día ${todayStatus.cycleDay} del ciclo · Fertilidad máxima`
      : `Cycle day ${todayStatus.cycleDay} · Peak fertility`;
    badgeText = isEs ? 'Probabilidad de embarazo: Alta' : 'Pregnancy chance: High';
  } else if (todayStatus.isFertileToday) {
    ringPct = Math.min(100, Math.round(((todayStatus.cycleDay || 12) / effectiveCycleLength) * 100));
    ringColor = '#0C7A70';
    ringTextColor = '#0A5E57';
    ringSoftBg = '#ECF9F7';
    mainTitle =
      todayStatus.daysUntilOvulation === 1
        ? isEs
          ? 'Ovulación mañana'
          : 'Ovulation tomorrow'
        : isEs
          ? `Ovulación en ${todayStatus.daysUntilOvulation} días`
          : `Ovulation in ${todayStatus.daysUntilOvulation} days`;
    mainSubtitle = isEs
      ? `Ventana fértil activa · Día ${todayStatus.cycleDay} del ciclo`
      : `Fertile window active · Cycle day ${todayStatus.cycleDay}`;
    badgeText = isEs ? 'Ventana Fértil' : 'Fertile Window';
  } else {
    ringPct = Math.min(100, Math.round(((todayStatus.cycleDay || 1) / effectiveCycleLength) * 100));
    ringColor = todayStatus.isPmsWindow ? '#7042D6' : phaseInfo.color;
    ringTextColor = todayStatus.isPmsWindow ? '#5225B3' : phaseInfo.textColor || '#961A3B';
    ringSoftBg = todayStatus.isPmsWindow ? '#F4F0FE' : phaseInfo.softBg || '#FDF0F3';
    const dLeft = Math.max(0, todayStatus.daysUntilNextPeriod ?? 0);
    mainTitle =
      dLeft === 0
        ? isEs
          ? 'Período esperado hoy'
          : 'Period expected today'
        : isEs
          ? `Período en ${dLeft} ${dLeft === 1 ? 'día' : 'días'}`
          : `Period in ${dLeft} ${dLeft === 1 ? 'day' : 'days'}`;
    mainSubtitle =
      todayStatus.cycleDay != null
        ? isEs
          ? `Día ${todayStatus.cycleDay} de ${effectiveCycleLength} · Próximo: ${todayStatus.nextPeriodDate || '—'}`
          : `Day ${todayStatus.cycleDay} of ${effectiveCycleLength} · Next: ${todayStatus.nextPeriodDate || '—'}`
        : isEs
          ? `Inicio previsto: ${todayStatus.nextPeriodDate || '—'}`
          : `Planned start: ${todayStatus.nextPeriodDate || '—'}`;
    badgeText = todayStatus.isPmsWindow
      ? isEs
        ? 'Alerta SPM · Próximo período'
        : 'PMS Alert · Period approaching'
      : phaseInfo.title[isEs ? 'es' : 'en'];
  }

  const r = 84;
  const circ = 2 * Math.PI * r;
  const targetOffset = circ * (1 - Math.max(4, Math.min(100, ringPct)) / 100);

  return (
    <div className="cycle-hero-ring-card glass-card">
      <div className="cycle-ring-layout">
        <div className="cycle-ring-visual">
          <svg viewBox="0 0 210 210" className="cycle-ring-svg" aria-hidden="true">
            <defs>
              <linearGradient id="cycleRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={ringColor} />
                <stop offset="100%" stopColor={mode === 'conceive' ? '#34D399' : '#F472B6'} />
              </linearGradient>
            </defs>
            <circle
              cx="105"
              cy="105"
              r={r}
              fill="none"
              stroke="rgba(128, 108, 132, 0.14)"
              strokeWidth="13"
            />
            <motion.circle
              cx="105"
              cy="105"
              r={r}
              fill="none"
              stroke="url(#cycleRingGrad)"
              strokeWidth="13"
              strokeLinecap="round"
              strokeDasharray={circ}
              initial={{ strokeDashoffset: circ }}
              animate={{ strokeDashoffset: targetOffset }}
              transition={SPRING_GENTLE}
              transform="rotate(-90 105 105)"
            />
          </svg>
          <div className="cycle-ring-center">
            <span className="cycle-ring-badge" style={{ background: ringSoftBg, color: ringTextColor }}>
              {badgeText}
            </span>
            <motion.strong
              key={mainTitle}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={SPRING_SNAPPY}
              className="cycle-ring-title"
            >
              {mainTitle}
            </motion.strong>
            <span className="cycle-ring-sub">{mainSubtitle}</span>
          </div>
        </div>

        <div className="cycle-hero-actions-col">
          <div className="cycle-hero-chance-row">
            {mode !== 'pregnancy' ? (
              <div className={`cycle-chance-pill is-${todayStatus.pregnancyChance}`}>
                <Sparkles size={14} />
                <span>
                  {isEs ? 'Probabilidad de embarazo hoy:' : 'Pregnancy chance today:'}{' '}
                  <strong>
                    {todayStatus.pregnancyChance === 'high'
                      ? isEs
                        ? 'Alta'
                        : 'High'
                      : todayStatus.pregnancyChance === 'medium'
                        ? isEs
                          ? 'Media'
                          : 'Medium'
                        : isEs
                          ? 'Baja'
                          : 'Low'}
                  </strong>
                </span>
              </div>
            ) : (
              <div className="cycle-chance-pill is-pregnancy">
                <Baby size={14} />
                <span>
                  {isEs ? 'Fecha probable de parto (FPP):' : 'Estimated due date:'}{' '}
                  <strong>{pregnancyInfo?.dueDate || '—'}</strong>
                </span>
              </div>
            )}
          </div>

          <div className="cycle-phase-mini-box" style={{ borderColor: `${ringColor}55`, background: ringSoftBg }}>
            <strong style={{ color: ringTextColor }}>
              {mode === 'pregnancy'
                ? isEs
                  ? `Trimestre ${pregnancyInfo?.trimester || 1} · Monitoreo Gestacional`
                  : `Trimester ${pregnancyInfo?.trimester || 1} · Gestational Tracking`
                : phaseInfo.title[isEs ? 'es' : 'en']}
            </strong>
            <p>
              {mode === 'pregnancy'
                ? isEs
                  ? 'Anota semanalmente tu peso, hidratación, descanso y síntomas para llevar un control ordenado a tus controles prenatales.'
                  : 'Track weight, hydration, sleep, and symptoms weekly to bring clear notes to your prenatal visits.'
                : phaseInfo.hormones[isEs ? 'es' : 'en']}
            </p>
            <span className="cycle-phase-tip">
              💡 {mode === 'perimenopause'
                ? isEs
                  ? 'En perimenopausia los ciclos pueden variar más: registra sofocos, sueño y ánimo para detectar tus detonantes.'
                  : 'During perimenopause cycles vary more: log hot flashes, sleep, and mood to spot triggers.'
                : phaseInfo.tip[isEs ? 'es' : 'en']}
            </span>
          </div>

          <div className="cycle-hero-btn-row">
            {mode !== 'pregnancy' ? (
              <SpringButton
                className={`btn-primary cycle-period-cta ${todayStatus.isPeriodToday ? 'is-active-period' : ''}`}
                onClick={() =>
                  todayStatus.isPeriodToday
                    ? onToggleTodayPeriod(todayKey)
                    : onLogPeriodToday(todayKey)
                }
              >
                <Droplets size={16} />
                {todayStatus.isPeriodToday
                  ? isEs
                    ? 'Quitar marca de hoy'
                    : 'Unmark today'
                  : isEs
                    ? 'Registrar inicio de período hoy'
                    : 'Log period start today'}
              </SpringButton>
            ) : (
              <SpringButton className="btn-primary" onClick={() => onOpenQuickLog(todayKey)}>
                <Plus size={16} />
                {isEs ? 'Anotar peso y síntomas' : 'Log weight & symptoms'}
              </SpringButton>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ===================== GUIDED HEALTH ASSISTANT (STEP 5 OF PDF) ===================== */
const GUIDED_CHECKS = {
  delay: {
    id: 'delay',
    emoji: '⏳',
    title: { es: '¿Por qué tengo un retraso?', en: 'Why is my period late?' },
    question: {
      es: '¿Cuál de estas situaciones coincide mejor con tu último mes?',
      en: 'Which of these matches your last month best?',
    },
    options: [
      {
        id: 'stress',
        label: { es: 'Estrés alto, poco sueño o cambios bruscos de rutina', en: 'High stress, poor sleep, or routine changes' },
        advice: {
          es: 'El estrés eleva el cortisol y puede retrasar la ovulación varios días. Sigue registrando sueño y síntomas; si el retraso supera 7–10 días, considera una prueba de embarazo o consulta médica.',
          en: 'Stress raises cortisol and can delay ovulation by several days. Keep logging sleep & symptoms; if late by >7–10 days, consider a pregnancy test or medical check.',
        },
      },
      {
        id: 'unprotected',
        label: { es: 'Hubo actividad sexual sin protección en días fértiles', en: 'Unprotected sex during fertile days' },
        advice: {
          es: 'Te recomendamos realizar una prueba de embarazo con la primera orina de la mañana. Si resulta positiva, puedes cambiar tu modo a "Seguir mi embarazo" arriba.',
          en: 'Consider taking a morning pregnancy test. If positive, you can switch directly to "Track pregnancy" mode above.',
        },
      },
      {
        id: 'irregular',
        label: { es: 'Mis ciclos suelen variar más de 7 días con frecuencia', en: 'My cycles frequently vary by more than 7 days' },
        advice: {
          es: 'La irregularidad persistente puede relacionarse con desbalances hormonales, tiroides, SOP o perimenopausia. Usa "Exportar Informe Médico PDF" para llevar tu historial a tu ginecólogo.',
          en: 'Persistent irregularity can relate to hormonal shifts, thyroid, PCOS, or perimenopause. Export your Medical PDF Report to share with your doctor.',
        },
      },
    ],
  },
  pain: {
    id: 'pain',
    emoji: '🩺',
    title: { es: 'Dolor pélvico o cólicos fuertes', en: 'Pelvic pain or strong cramps' },
    question: {
      es: '¿Cómo describirías el dolor que sientes hoy?',
      en: 'How would you describe the pain you feel today?',
    },
    options: [
      {
        id: 'mild',
        label: { es: 'Cólicos leves los primeros 1–2 días del sangrado', en: 'Mild cramps on the first 1–2 bleeding days' },
        advice: {
          es: 'Es común por las prostaglandinas uterinas. Calor local en el abdomen, estiramientos suaves e hidratación tibia suelen aliviarlo.',
          en: 'Common due to uterine prostaglandins. Local heat, gentle stretching, and warm fluids usually help.',
        },
      },
      {
        id: 'severe',
        label: { es: 'Dolor intenso que interfiere con mis actividades o no cede', en: 'Severe pain disrupting daily life' },
        advice: {
          es: 'El dolor incapacitante no debe normalizarse: podría indicar endometriosis, miomas o inflamación pélvica. Agenda una evaluación ginecológica llevando tu informe de síntomas.',
          en: 'Debilitating pain should not be normalized—it may warrant checking for endometriosis or fibroids. Book a medical visit with your logged symptom report.',
        },
      },
    ],
  },
  flow: {
    id: 'flow',
    emoji: '💧',
    title: { es: 'Cambios en el flujo menstrual o cervical', en: 'Changes in menstrual or cervical flow' },
    question: {
      es: '¿Qué cambio notaste recientemente?',
      en: 'What change did you notice recently?',
    },
    options: [
      {
        id: 'eggwhite',
        label: { es: 'Flujo transparente y elástico (tipo clara de huevo)', en: 'Clear, stretchy fluid (egg-white texture)' },
        advice: {
          es: '¡Señal fisiológica saludable! Indica pico de estrógeno y máxima fertilidad cerca de tu ovulación.',
          en: 'Healthy physiological sign! It indicates peak estrogen and high fertility close to ovulation.',
        },
      },
      {
        id: 'heavy',
        label: { es: 'Sangrado muy abundante (>7 días o cambio cada 1–2h)', en: 'Very heavy bleeding (>7 days or soaking every 1–2h)' },
        advice: {
          es: 'Un sangrado excesivamente abundante o prolongado puede causar fatiga por pérdida de hierro. Consulta con un especialista y regístralo en tu calendario.',
          en: 'Excessively heavy or long bleeding can deplete iron levels. Consult a healthcare specialist and keep logging flow intensity.',
        },
      },
    ],
  },
};

/* ===================== MAIN CYCLE VIEW COMPONENT ===================== */
export default function CycleView({
  state,
  todayKey,
  t,
  onUpdateMenstrualCycle,
  onTogglePeriodDay,
  onLogPeriodRange,
  onUpdateCycleDailyLog,
  onResetMenstrualCycle,
}) {
  const isEs = state.lang === 'es';
  const cycle = state.menstrualCycle || EMPTY_CYCLE;
  const analytics = useMemo(() => computeCycleAnalytics(cycle, todayKey), [cycle, todayKey]);

  // PIN Privacy Lock: whenever a valid 4-digit PIN is enabled, require unlocking once per visit
  const hasValidPin = Boolean(cycle.privacy?.pinEnabled && /^\d{4}$/.test(cycle.privacy?.pinCode || ''));
  const [unlockedSession, setUnlockedSession] = useState(false);
  const [pinEntry, setPinEntry] = useState('');
  const [pinError, setPinError] = useState(false);

  // Sub-tabs: 'today' | 'calendar' | 'patterns' | 'guide'
  const [subTab, setSubTab] = useState('today');
  const [showOnboardingEditor, setShowOnboardingEditor] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  // Onboarding / Setup drafts
  const [draftMode, setDraftMode] = useState(cycle.mode || 'track');
  const [draftLastStart, setDraftLastStart] = useState(cycle.lastPeriodStart || '');
  const [draftDueDate, setDraftDueDate] = useState(cycle.dueDate || '');
  const [draftCycleLen, setDraftCycleLen] = useState(cycle.cycleLength || 28);
  const [draftPeriodLen, setDraftPeriodLen] = useState(cycle.periodLength || 5);

  // Calendar view month
  const todayDt = parseDateKey(todayKey);
  const [viewYear, setViewYear] = useState(todayDt.getFullYear());
  const [viewMonth, setViewMonth] = useState(todayDt.getMonth());
  const [editPeriodsMode, setEditPeriodsMode] = useState(false);

  // Quick Daily Log Sheet (Flo `+` button) & buffered biometric inputs (prevent premature clamping mid-typing)
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [logDate, setLogDate] = useState(todayKey);
  const [weightDraft, setWeightDraft] = useState('');
  const [bbtDraft, setBbtDraft] = useState('');

  // Guided Health Assistant interactive selection
  const [activeCheckId, setActiveCheckId] = useState('delay');
  const [selectedAnswerId, setSelectedAnswerId] = useState(null);

  // Partner share & PIN setup feedback
  const [partnerCopied, setPartnerCopied] = useState(false);
  const [newPinDraft, setNewPinDraft] = useState('');
  const [pinSavedMsg, setPinSavedMsg] = useState(false);

  const syncBiometricDraftsForDate = (targetKey) => {
    const rec = cycle.dailyLogs?.[targetKey];
    setWeightDraft(rec?.weightKg != null ? String(rec.weightKg) : '');
    setBbtDraft(rec?.bbt != null ? String(rec.bbt) : '');
  };

  const openQuickLogForDate = (targetKey) => {
    const key = targetKey || todayKey;
    setLogDate(key);
    syncBiometricDraftsForDate(key);
    setLogModalOpen(true);
  };

  const handleConfirmResetCycle = () => {
    if (typeof onResetMenstrualCycle === 'function') {
      onResetMenstrualCycle();
    }
    setDraftMode('track');
    setDraftLastStart('');
    setDraftDueDate('');
    setDraftCycleLen(28);
    setDraftPeriodLen(5);
    setSubTab('today');
    setShowOnboardingEditor(false);
    setEditPeriodsMode(false);
    setLogModalOpen(false);
    setUnlockedSession(false);
    setPinEntry('');
    setPinError(false);
    setNewPinDraft('');
    setConfirmResetOpen(false);
    setWeightDraft('');
    setBbtDraft('');
  };

  const activeLog = cycle.dailyLogs?.[logDate] || {
    flow: analytics.confirmedPeriodSet.has(logDate) ? 'medium' : 'none',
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

  const handleSaveOnboarding = (skipDates = false) => {
    const safeCycleLen = Math.max(21, Math.min(45, Number(draftCycleLen) || 28));
    const safePeriodLen = Math.max(2, Math.min(10, Number(draftPeriodLen) || 5));
    const prevStart = cycle.lastPeriodStart || '';
    onUpdateMenstrualCycle({
      onboarded: true,
      mode: draftMode,
      cycleLength: safeCycleLen,
      periodLength: safePeriodLen,
      lastPeriodStart: skipDates ? '' : draftLastStart,
      dueDate: draftMode === 'pregnancy' && !skipDates ? draftDueDate : '',
    });
    if (!skipDates && draftLastStart && draftMode !== 'pregnancy') {
      onLogPeriodRange(draftLastStart, safePeriodLen, prevStart);
    }
    setShowOnboardingEditor(false);
  };

  const handleToggleArrayItem = (field, itemId) => {
    const current = Array.isArray(activeLog[field]) ? activeLog[field] : [];
    const next = current.includes(itemId)
      ? current.filter((x) => x !== itemId)
      : [...current, itemId];
    onUpdateCycleDailyLog(logDate, { [field]: next });
  };

  const handlePinDigit = (digit) => {
    const next = (pinEntry + digit).slice(0, 4);
    setPinEntry(next);
    setPinError(false);
    if (next.length === 4) {
      if (next === cycle.privacy?.pinCode) {
        setUnlockedSession(true);
        setPinEntry('');
      } else {
        setPinError(true);
        setTimeout(() => setPinEntry(''), 420);
      }
    }
  };

  const handleCopyPartnerSummary = async () => {
    const phaseInfo = PHASE_DETAILS[analytics.todayStatus.phase] || PHASE_DETAILS.unknown;
    const summaryText = isEs
      ? `🌸 Resumen Flo para Parejas (${cycle.partnerCode || 'FLO-SNOOPY'})\n• Fase actual: ${phaseInfo.title.es}\n• Próximo período estimado: ${analytics.todayStatus.nextPeriodDate || 'En calibración'}\n• Ventana fértil: ${analytics.todayStatus.isFertileToday ? 'Activa hoy' : analytics.todayStatus.nextOvulationDate ? `Ovulación aprox. ${analytics.todayStatus.nextOvulationDate}` : 'Por calcular'}\n• Consejo de apoyo: ${phaseInfo.tip.es}\n(Privacidad protegida: sin notas personales ni diario privado)`
      : `🌸 Flo for Partners Summary (${cycle.partnerCode || 'FLO-SNOOPY'})\n• Current phase: ${phaseInfo.title.en}\n• Next estimated period: ${analytics.todayStatus.nextPeriodDate || 'Calibrating'}\n• Fertile window: ${analytics.todayStatus.isFertileToday ? 'Active today' : analytics.todayStatus.nextOvulationDate ? `Est. ovulation ${analytics.todayStatus.nextOvulationDate}` : 'Calibrating'}\n• Support tip: ${phaseInfo.tip.en}\n(Privacy protected: private notes are never shared)`;

    try {
      await navigator.clipboard.writeText(summaryText);
    } catch {
      // ignore clipboard restrictions
    }
    setPartnerCopied(true);
    setTimeout(() => setPartnerCopied(false), 2600);
  };

  const activeModeMeta = CYCLE_MODES.find((m) => m.id === analytics.mode) || CYCLE_MODES[0];

  /* ===================== PIN LOCK OVERLAY ===================== */
  if (hasValidPin && !unlockedSession) {
    return (
      <div className="section-page">
        <div className="glass-card cycle-pin-lock-card">
          <div className="cycle-pin-lock-icon">
            <Lock size={26} />
          </div>
          <h2>{isEs ? 'Ciclo Menstrual Protegido' : 'Menstrual Cycle Locked'}</h2>
          <p className="themes-helper-text">
            {isEs
              ? 'Ingresa tu PIN de 4 dígitos para acceder a tu diario privado de ciclo.'
              : 'Enter your 4-digit PIN to open your private cycle diary.'}
          </p>

          <motion.div
            className="cycle-pin-dots"
            animate={pinError ? { x: [-8, 8, -6, 6, 0] } : { x: 0 }}
            transition={{ duration: 0.32 }}
          >
            {[0, 1, 2, 3].map((idx) => (
              <span
                key={idx}
                className={`cycle-pin-dot ${pinEntry.length > idx ? 'filled' : ''} ${pinError ? 'error' : ''}`}
              />
            ))}
          </motion.div>

          <div className="cycle-pin-pad">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', '⌫'].map((key) => (
              <SpringButton
                key={key}
                className="cycle-pin-key"
                onClick={() => {
                  if (key === 'C') setPinEntry('');
                  else if (key === '⌫') setPinEntry((p) => p.slice(0, -1));
                  else handlePinDigit(key);
                }}
              >
                {key}
              </SpringButton>
            ))}
          </div>
        </div>
      </div>
    );
  }

  /* ===================== STEP 1: ONBOARDING / GOAL SETUP ===================== */
  const shouldShowSetup = !cycle.onboarded || showOnboardingEditor;

  return (
    <div className="section-page cycle-page">
      {/* Header */}
      <div className="page-header">
        <div>
          <div className="cycle-header-badges">
            <span
              className="cycle-mode-chip"
              style={{
                borderColor: activeModeMeta.accent,
                color: activeModeMeta.textColor || activeModeMeta.accent,
              }}
            >
              {activeModeMeta.emoji} {activeModeMeta.label[state.lang]}
            </span>
            {cycle.privacy?.anonymousMode && (
              <span className="cycle-anon-chip">
                <EyeOff size={12} /> {isEs ? 'Modo Anónimo' : 'Anonymous Mode'}
              </span>
            )}
          </div>
          <h1>{isEs ? 'Ciclo Menstrual' : 'Menstrual Cycle'}</h1>
          <p>
            {isEs
              ? 'Seguimiento predictivo de período, ventana fértil, ovulación, síntomas y bienestar hormonal.'
              : 'Predictive period, fertile window, ovulation, daily symptom & hormonal wellness tracker.'}
          </p>
        </div>
        <img src={SPRITES.spa} alt="Snoopy bienestar" className="page-header-sprite" />
      </div>

      {/* Onboarding / Mode & Cycle Setup Card */}
      <AnimatePresence initial={false}>
        {shouldShowSetup && (
          <motion.section
            key="cycle-setup"
            className="glass-card cycle-setup-card"
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={SPRING_GENTLE}
          >
            <div className="cycle-setup-head">
              <div>
                <h2 className="card-title" style={{ marginBottom: 4 }}>
                  {isEs ? '1. Configuración inicial y objetivo' : '1. Initial setup & goal'}
                </h2>
                <p className="themes-helper-text">
                  {isEs
                    ? 'Elige tu modo principal e ingresa tu último período y promedios. Si no recuerdas las fechas exactas, puedes omitirlas y calibrar después.'
                    : 'Choose your main goal and enter your last period & averages. You can skip dates and calibrate later.'}
                </p>
              </div>
              {cycle.onboarded && (
                <SpringButton className="icon-mini-btn" onClick={() => setShowOnboardingEditor(false)} aria-label="Cerrar">
                  <X size={17} />
                </SpringButton>
              )}
            </div>

            {/* 4 Flo Modes Visual Cards */}
            <div className="cycle-modes-grid">
              {CYCLE_MODES.map((m) => {
                const active = draftMode === m.id;
                return (
                  <motion.button
                    key={m.id}
                    type="button"
                    className={`cycle-mode-card ${active ? 'active' : ''}`}
                    style={
                      active
                        ? {
                            borderColor: m.accent,
                            background: '#ffffff',
                            boxShadow: `0 0 0 3px ${m.accent}24, 0 8px 18px rgba(24, 16, 36, 0.08)`,
                          }
                        : undefined
                    }
                    onClick={() => setDraftMode(m.id)}
                    whileHover={{ y: -2, scale: 1.015 }}
                    whileTap={{ scale: 0.97 }}
                    transition={SPRING_SNAPPY}
                  >
                    <div className="cycle-mode-card-top">
                      <span className="cycle-mode-emoji">{m.emoji}</span>
                      <strong>{m.label[state.lang]}</strong>
                    </div>
                    <span className="cycle-mode-focus">{m.focus[state.lang]}</span>
                    <p className="cycle-mode-desc">{m.highlights[state.lang]}</p>
                  </motion.button>
                );
              })}
            </div>

            {/* Cycle Numbers & Dates */}
            <div className="cycle-setup-inputs-grid">
              <div className="field-group">
                <label htmlFor="cycle-last-start">
                  {isEs ? 'Fecha de inicio de tu último período (opcional)' : 'Last period start date (optional)'}
                </label>
                <input
                  id="cycle-last-start"
                  type="date"
                  className="pill-input"
                  value={draftLastStart}
                  onChange={(e) => setDraftLastStart(e.target.value)}
                />
              </div>

              {draftMode === 'pregnancy' ? (
                <div className="field-group">
                  <label htmlFor="cycle-due-date">
                    {isEs ? 'Fecha probable de parto — FPP (opcional)' : 'Estimated due date (optional)'}
                  </label>
                  <input
                    id="cycle-due-date"
                    type="date"
                    className="pill-input"
                    value={draftDueDate}
                    onChange={(e) => setDraftDueDate(e.target.value)}
                  />
                </div>
              ) : (
                <>
                  <div className="field-group">
                    <label htmlFor="cycle-period-len">
                      {isEs ? 'Duración habitual del sangrado (días)' : 'Typical period duration (days)'}
                    </label>
                    <input
                      id="cycle-period-len"
                      type="number"
                      min="2"
                      max="10"
                      className="pill-input"
                      value={draftPeriodLen}
                      onChange={(e) => setDraftPeriodLen(e.target.value)}
                    />
                  </div>

                  <div className="field-group">
                    <label htmlFor="cycle-avg-len">
                      {isEs ? 'Longitud promedio de tu ciclo (días)' : 'Average cycle length (days)'}
                    </label>
                    <input
                      id="cycle-avg-len"
                      type="number"
                      min="21"
                      max="45"
                      className="pill-input"
                      value={draftCycleLen}
                      onChange={(e) => setDraftCycleLen(e.target.value)}
                    />
                  </div>
                </>
              )}
            </div>

            <div className="cycle-setup-actions">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <SpringButton className="btn-soft" onClick={() => handleSaveOnboarding(true)}>
                  {isEs ? 'No recuerdo la fecha (omitir y calibrar después)' : "Don't remember date (skip for now)"}
                </SpringButton>
                {cycle.onboarded && !confirmResetOpen && (
                  <SpringButton
                    className="btn-soft cycle-reset-trigger-btn"
                    onClick={() => setConfirmResetOpen(true)}
                  >
                    <RotateCcw size={14} />
                    {isEs ? 'Reiniciar todo a cero' : 'Reset all to zero'}
                  </SpringButton>
                )}
              </div>
              <SpringButton className="btn-primary" onClick={() => handleSaveOnboarding(false)}>
                <Check size={16} />
                {isEs ? 'Guardar y calcular predicciones' : 'Save & calculate predictions'}
              </SpringButton>
            </div>

            {cycle.onboarded && confirmResetOpen && (
              <div className="cycle-reset-confirm-bar" role="alert">
                <span>
                  {isEs
                    ? '¿Reiniciar el ciclo desde cero? Se borrarán fechas, historial, síntomas diarios y PIN.'
                    : 'Reset cycle from scratch? This clears dates, period history, daily symptoms, and PIN.'}
                </span>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <SpringButton className="btn-soft" onClick={() => setConfirmResetOpen(false)}>
                    {isEs ? 'Cancelar' : 'Cancel'}
                  </SpringButton>
                  <SpringButton className="btn-primary cycle-reset-danger-btn" onClick={handleConfirmResetCycle}>
                    <RotateCcw size={14} />
                    {isEs ? 'Sí, reiniciar a cero' : 'Yes, reset to zero'}
                  </SpringButton>
                </div>
              </div>
            )}
          </motion.section>
        )}
      </AnimatePresence>

      {/* Animate UI Sliding Segmented Navigation (hidden during initial 1-step onboarding) */}
      {cycle.onboarded && (
        <div className="cycle-top-controls">
          <SpringTabs
            layoutId="cycle-subtabs-pill"
            value={subTab}
            onChange={setSubTab}
            ariaLabel={isEs ? 'Secciones del ciclo' : 'Cycle sections'}
            tabs={[
              { id: 'today', label: isEs ? 'Hoy' : 'Today', icon: Heart },
              { id: 'calendar', label: isEs ? 'Calendario' : 'Calendar', icon: CalendarIcon },
              { id: 'patterns', label: isEs ? 'Patrones' : 'Patterns', icon: BarChart3 },
              { id: 'guide', label: isEs ? 'Guía y Ajustes' : 'Insights & Settings', icon: Stethoscope },
            ]}
          />

          <div className="cycle-top-right-btns">
            <SpringButton
              className="btn-soft"
              onClick={() => {
                setDraftMode(cycle.mode || 'track');
                setDraftLastStart(cycle.lastPeriodStart || '');
                setDraftDueDate(cycle.dueDate || '');
                setDraftCycleLen(cycle.cycleLength || 28);
                setDraftPeriodLen(cycle.periodLength || 5);
                setShowOnboardingEditor((v) => !v);
              }}
            >
              <SlidersHorizontal size={15} />
              {isEs ? 'Modo / Fechas' : 'Mode / Setup'}
            </SpringButton>

            <SpringButton
              className="btn-primary cycle-fab-inline"
              onClick={() => openQuickLogForDate(todayKey)}
            >
              <Plus size={16} />
              {isEs ? 'Registro de hoy' : "Today's log"}
            </SpringButton>
          </div>
        </div>
      )}

      {/* ===================== SUB-TAB 1: HOY (ANILLO + TARJETAS HORMONALES + RESUMEN) ===================== */}
      <AnimatePresence mode="wait">
        {cycle.onboarded && subTab === 'today' && (
          <motion.div
            key="tab-today"
            className="cycle-tab-stack"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            <CycleHeroRing
              analytics={analytics}
              isEs={isEs}
              todayKey={todayKey}
              onLogPeriodToday={(dKey) => onLogPeriodRange(dKey, analytics.effectivePeriodLength)}
              onToggleTodayPeriod={onTogglePeriodDay}
              onOpenQuickLog={openQuickLogForDate}
            />

            {/* Mode-Adaptive Key Indicators Row (from PDF Table of 4 Modes) */}
            <div className="cycle-kpi-grid">
              <div className="glass-card cycle-kpi-card">
                <span className="cycle-kpi-label">{isEs ? 'Ciclo promedio' : 'Avg cycle'}</span>
                <strong className="cycle-kpi-val">
                  {analytics.effectiveCycleLength} {isEs ? 'días' : 'days'}
                </strong>
                <span className="cycle-kpi-sub">
                  {analytics.cycleIntervals.length >= 2
                    ? isEs
                      ? 'Recalculado con tus registros'
                      : 'Auto-calibrated from logs'
                    : isEs
                      ? 'Promedio base configurado'
                      : 'Configured baseline'}
                </span>
              </div>

              <div className="glass-card cycle-kpi-card">
                <span className="cycle-kpi-label">{isEs ? 'Duración sangrado' : 'Period length'}</span>
                <strong className="cycle-kpi-val">
                  {analytics.effectivePeriodLength} {isEs ? 'días' : 'days'}
                </strong>
                <span className="cycle-kpi-sub">
                  {analytics.confirmedPeriods.length} {isEs ? 'períodos confirmados' : 'confirmed periods'}
                </span>
              </div>

              <div className="glass-card cycle-kpi-card">
                <span className="cycle-kpi-label">
                  {analytics.mode === 'conceive'
                    ? isEs
                      ? 'Próxima ovulación'
                      : 'Next ovulation'
                    : analytics.mode === 'pregnancy'
                      ? isEs
                        ? 'Trimestre activo'
                        : 'Active trimester'
                      : isEs
                        ? 'Próximo período'
                        : 'Next period'}
                </span>
                <strong className="cycle-kpi-val">
                  {analytics.mode === 'pregnancy'
                    ? `${isEs ? 'Trimestre' : 'Trimester'} ${analytics.pregnancyInfo?.trimester || 1}`
                    : analytics.mode === 'conceive'
                      ? analytics.todayStatus.nextOvulationDate || '—'
                      : analytics.todayStatus.nextPeriodDate || '—'}
                </strong>
                <span className="cycle-kpi-sub">
                  {analytics.todayStatus.isPmsWindow
                    ? isEs
                      ? '⚠️ Ventana de SPM activa'
                      : '⚠️ PMS window active'
                    : analytics.todayStatus.isFertileToday
                      ? isEs
                        ? '🩵 Ventana fértil activa'
                        : '🩵 Fertile window active'
                      : activeModeMeta.focus[state.lang]}
                </span>
              </div>
            </div>

            {/* Today's Logged Summary Card */}
            <section className="glass-card">
              <div className="cycle-card-head-row" style={{ marginBottom: 8 }}>
                <h2 className="card-title" style={{ marginBottom: 0 }}>
                  {isEs ? `Síntomas y notas de hoy (${todayKey})` : `Today's symptoms & notes (${todayKey})`}
                </h2>
                <SpringButton className="btn-soft" onClick={() => openQuickLogForDate(todayKey)}>
                  {isEs ? 'Editar' : 'Edit'}
                </SpringButton>
              </div>

              {(() => {
                const tLog = cycle.dailyLogs?.[todayKey];
                const hasData =
                  tLog &&
                  ((tLog.flow && tLog.flow !== 'none') ||
                    (tLog.symptoms?.length || 0) > 0 ||
                    (tLog.moods?.length || 0) > 0 ||
                    tLog.cervicalFluid ||
                    tLog.ovulationTest ||
                    tLog.bbt ||
                    tLog.weightKg ||
                    tLog.note);

                if (!hasData) {
                  return (
                    <div className="cycle-empty-today">
                      <span>🌸</span>
                      <span>
                        {isEs
                          ? 'Aún no has registrado síntomas hoy. Un registro rápido mejora tus predicciones.'
                          : 'No symptoms logged yet today. A quick log improves your predictions.'}
                      </span>
                    </div>
                  );
                }

                return (
                  <div className="cycle-today-chips">
                    {tLog.flow && tLog.flow !== 'none' && (
                      <span className="cycle-summary-chip is-period">
                        🩸 {FLOW_LEVELS.find((f) => f.id === tLog.flow)?.label[state.lang]}
                      </span>
                    )}
                    {(tLog.symptoms || []).map((id) => {
                      const s = PHYSICAL_SYMPTOMS.find((x) => x.id === id);
                      return (
                        <span key={id} className="cycle-summary-chip">
                          {s?.emoji} {s?.label[state.lang] || id}
                        </span>
                      );
                    })}
                    {(tLog.moods || []).map((id) => {
                      const m = CYCLE_MOODS.find((x) => x.id === id);
                      return (
                        <span key={id} className="cycle-summary-chip is-mood">
                          {m?.emoji} {m?.label[state.lang] || id}
                        </span>
                      );
                    })}
                    {tLog.cervicalFluid && (
                      <span className="cycle-summary-chip is-fertile">
                        💧 {CERVICAL_FLUID_OPTIONS.find((x) => x.id === tLog.cervicalFluid)?.label[state.lang]}
                      </span>
                    )}
                    {tLog.ovulationTest && (
                      <span className="cycle-summary-chip is-fertile">
                        🧪 {OVULATION_TEST_OPTIONS.find((x) => x.id === tLog.ovulationTest)?.label[state.lang]}
                      </span>
                    )}
                    {tLog.bbt && (
                      <span className="cycle-summary-chip">
                        🌡️ {tLog.bbt} °C
                      </span>
                    )}
                    {tLog.weightKg && (
                      <span className="cycle-summary-chip">
                        ⚖️ {tLog.weightKg} kg
                      </span>
                    )}
                    {tLog.note && <p className="cycle-today-note">“{tLog.note}”</p>}
                  </div>
                );
              })()}
            </section>
          </motion.div>
        )}

        {/* ===================== SUB-TAB 2: CALENDARIO VISUAL ESTILO FLO ===================== */}
        {cycle.onboarded && subTab === 'calendar' && (
          <motion.div
            key="tab-calendar"
            className="cycle-tab-stack"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            <section className="glass-card">
              <div className="cycle-cal-top-bar">
                <div className="money-cal-nav">
                  <SpringButton className="icon-mini-btn" onClick={() => handleChangeMonth(-1)} aria-label="Mes anterior">
                    <ChevronLeft size={17} />
                  </SpringButton>
                  <h2 className="card-title" style={{ marginBottom: 0 }}>
                    {t.months[viewMonth]} {viewYear}
                  </h2>
                  <SpringButton className="icon-mini-btn" onClick={() => handleChangeMonth(1)} aria-label="Mes siguiente">
                    <ChevronRight size={17} />
                  </SpringButton>
                </div>

                <div className="cycle-cal-mode-switch">
                  <span className="cycle-cal-switch-label">
                    {isEs ? 'Tocar para marcar período:' : 'Tap to toggle period:'}
                  </span>
                  <SpringSwitch
                    checked={editPeriodsMode}
                    onCheckedChange={setEditPeriodsMode}
                    activeColor="#D93860"
                    ariaLabel={isEs ? 'Editar días de período en el calendario' : 'Edit period days on calendar'}
                    thumbIconOn={<Droplets size={11} color="#D93860" />}
                  />
                </div>
              </div>

              <div className="money-cal-weekdays">
                {t.daysShort.map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </div>

              <div className="cycle-cal-grid">
                {calendarCells.map((cell, idx) => {
                  if (!cell) return <span key={`empty-${idx}`} className="money-cal-empty" />;
                  const isConfirmed = analytics.confirmedPeriodSet.has(cell.key);
                  const isPredicted = !isConfirmed && analytics.predictedPeriodSet.has(cell.key);
                  const isOvulation = analytics.ovulationDaySet.has(cell.key);
                  const isFertile = !isConfirmed && analytics.fertileWindowSet.has(cell.key);
                  const isToday = cell.key === todayKey;
                  const log = cycle.dailyLogs?.[cell.key];
                  const hasLogDot = Boolean(
                    log &&
                      ((log.symptoms?.length || 0) > 0 ||
                        (log.moods?.length || 0) > 0 ||
                        log.ovulationTest ||
                        log.bbt ||
                        log.note)
                  );

                  return (
                    <motion.button
                      key={cell.key}
                      type="button"
                      className={`cycle-cal-day ${isConfirmed ? 'is-confirmed-period' : ''} ${isPredicted ? 'is-predicted-period' : ''} ${isFertile ? 'is-fertile' : ''} ${isOvulation ? 'is-ovulation' : ''} ${isToday ? 'is-today' : ''}`}
                      whileHover={{ scale: 1.06 }}
                      whileTap={{ scale: 0.92 }}
                      transition={SPRING_SNAPPY}
                      onClick={() =>
                        editPeriodsMode
                          ? onTogglePeriodDay(cell.key)
                          : openQuickLogForDate(cell.key)
                      }
                      title={cell.key}
                    >
                      <span className="cycle-cal-num">{cell.day}</span>
                      {isConfirmed && (
                        <span className="cycle-drop-badge solid" aria-label="Período confirmado">
                          <Droplets size={11} fill="currentColor" />
                        </span>
                      )}
                      {isPredicted && (
                        <span className="cycle-drop-badge dashed" aria-label="Período predicho">
                          <Droplets size={11} />
                        </span>
                      )}
                      {hasLogDot && <span className="cycle-log-mini-dot" aria-hidden="true" />}
                    </motion.button>
                  );
                })}
              </div>

              {/* Exact Flo Visual Reading Legend from Page 1 of PDF */}
              <div className="cycle-cal-legend">
                <span>
                  <i className="cycle-legend-chip solid-red" />
                  {isEs ? 'Menstruación confirmada (línea continua)' : 'Confirmed period (solid)'}
                </span>
                <span>
                  <i className="cycle-legend-chip dashed-red" />
                  {isEs ? 'Predicción de período (punteada)' : 'Predicted period (dashed)'}
                </span>
                <span>
                  <i className="cycle-legend-chip fertile-teal" />
                  {isEs ? 'Ventana fértil (turquesa)' : 'Fertile window (turquoise)'}
                </span>
                <span>
                  <i className="cycle-legend-chip ovulation-ring" />
                  {isEs ? 'Día estimado de ovulación (círculo punteado)' : 'Estimated ovulation (dashed circle)'}
                </span>
              </div>
            </section>

            {/* Recalibrated Annual Forecast (Next 6 Predicted Cycles) */}
            {analytics.upcomingEvents.length > 0 && (
              <section className="glass-card">
                <h2 className="card-title" style={{ marginBottom: 10 }}>
                  {isEs ? 'Próximos ciclos proyectados (recalculados automáticamente)' : 'Upcoming projected cycles (auto-recalibrated)'}
                </h2>
                <div className="cycle-upcoming-grid">
                  {analytics.upcomingEvents.slice(0, 6).map((ev) => (
                    <div key={ev.cycleNumber} className="cycle-upcoming-card">
                      <span className="cycle-up-period">
                        🩸 {ev.periodStart} → {ev.periodEnd}
                      </span>
                      <span className="cycle-up-fertile">
                        🩵 {isEs ? 'Fértil desde' : 'Fertile from'} {ev.fertileStart} · ✨ {isEs ? 'Ovulación' : 'Ovulation'}:{' '}
                        <strong>{ev.ovulationDay}</strong>
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </motion.div>
        )}

        {/* ===================== SUB-TAB 3: PATRONES, HISTORIAL Y CURVA BBT ===================== */}
        {cycle.onboarded && subTab === 'patterns' && (
          <motion.div
            key="tab-patterns"
            className="cycle-tab-stack"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            {/* Cycle Length History SVG Bar Chart */}
            <section className="glass-card">
              <div className="cycle-card-head-row">
                <div>
                  <h2 className="card-title" style={{ marginBottom: 4 }}>
                    {isEs ? 'Historial y regularidad del ciclo' : 'Cycle history & regularity'}
                  </h2>
                  <p className="themes-helper-text">
                    {analytics.regularity === 'regular'
                      ? isEs
                        ? `Ciclo regular (variación de ${analytics.cycleVariation} días).`
                        : `Regular cycle (${analytics.cycleVariation}-day variation).`
                      : analytics.regularity === 'mild'
                        ? isEs
                          ? `Variación leve de ${analytics.cycleVariation} días entre ciclos.`
                          : `Mild ${analytics.cycleVariation}-day variation across cycles.`
                        : analytics.regularity === 'irregular'
                          ? isEs
                            ? `Variación irregular (${analytics.cycleVariation} días). Exporta tu informe médico para revisarlo.`
                            : `Irregular variation (${analytics.cycleVariation} days). Consider exporting your medical report.`
                          : isEs
                            ? 'Registra al menos 2 períodos distintos para activar la gráfica comparativa de regularidad.'
                            : 'Log at least 2 separate periods to unlock comparative regularity bars.'}
                  </p>
                </div>
                <SpringButton
                  className="btn-primary"
                  onClick={() =>
                    openPrintableMedicalReport({
                      analytics,
                      cycle,
                      userName: state.userName,
                      lang: state.lang,
                    })
                  }
                >
                  <FileText size={15} />
                  {isEs ? 'Informe Médico (PDF)' : 'Medical Report (PDF)'}
                </SpringButton>
              </div>

              {analytics.cycleIntervals.length > 0 ? (
                <div className="cycle-bars-list">
                  {analytics.cycleIntervals.slice(-6).reverse().map((item) => {
                    const widthPct = Math.min(100, Math.round((item.cycleLength / 45) * 100));
                    const periodPct = Math.min(widthPct, Math.round((item.periodLength / 45) * 100));
                    return (
                      <div key={item.start} className="cycle-bar-row">
                        <div className="cycle-bar-meta">
                          <strong>{item.start}</strong>
                          <span>
                            {item.cycleLength} {isEs ? 'días de ciclo' : 'cycle days'} · {item.periodLength}{' '}
                            {isEs ? 'días sangrado' : 'bleeding days'}
                          </span>
                        </div>
                        <div className="cycle-bar-track">
                          <motion.div
                            className="cycle-bar-total"
                            initial={{ width: 0 }}
                            animate={{ width: `${widthPct}%` }}
                            transition={SPRING_GENTLE}
                          >
                            <div
                              className="cycle-bar-bleed"
                              style={{ width: `${Math.round((periodPct / Math.max(1, widthPct)) * 100)}%` }}
                            />
                          </motion.div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="cycle-empty-today">
                  <span>📊</span>
                  <span>
                    {isEs
                      ? 'Cuando registres más de un período, aquí verás tus barras de duración y variación.'
                      : 'Once you log more than one period, your cycle length bars will appear here.'}
                  </span>
                </div>
              )}
            </section>

            {/* Basal Body Temperature (BBT) Curve */}
            <section className="glass-card">
              <h2 className="card-title" style={{ marginBottom: 4 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                  <Thermometer size={17} color="#0D9488" />
                  {isEs ? 'Curva de Temperatura Basal (BBT)' : 'Basal Body Temperature (BBT) Curve'}
                </span>
              </h2>
              <p className="themes-helper-text" style={{ marginBottom: 12 }}>
                {isEs
                  ? 'La temperatura suele subir entre 0.2 °C y 0.5 °C justo después de ovular.'
                  : 'Temperature typically rises 0.2°C–0.5°C right after ovulation.'}
              </p>

              {analytics.bbtSeries.length >= 2 ? (
                <div className="cycle-bbt-chart-wrap">
                  {(() => {
                    const pts = analytics.bbtSeries;
                    const vals = pts.map((p) => p.bbt);
                    const minV = Math.min(...vals) - 0.2;
                    const maxV = Math.max(...vals) + 0.2;
                    const span = Math.max(0.4, maxV - minV);
                    const W = 520;
                    const H = 140;
                    const coords = pts.map((p, i) => ({
                      ...p,
                      x: 24 + (i / Math.max(1, pts.length - 1)) * (W - 48),
                      y: H - 24 - ((p.bbt - minV) / span) * (H - 44),
                    }));
                    const pathD = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
                    return (
                      <svg viewBox={`0 0 ${W} ${H}`} className="cycle-bbt-svg">
                        <motion.path
                          d={pathD}
                          fill="none"
                          stroke="#0D9488"
                          strokeWidth="3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          initial={{ pathLength: 0 }}
                          animate={{ pathLength: 1 }}
                          transition={{ duration: 0.7, ease: 'easeOut' }}
                        />
                        {coords.map((c) => (
                          <g key={c.date}>
                            <circle
                              cx={c.x}
                              cy={c.y}
                              r="4.8"
                              fill={c.isOvulation ? '#D93860' : '#ffffff'}
                              stroke="#0D9488"
                              strokeWidth="2.5"
                            />
                            <text x={c.x} y={c.y - 10} textAnchor="middle" fontSize="9.5" fill="currentColor" fontWeight="700">
                              {c.bbt.toFixed(1)}°
                            </text>
                          </g>
                        ))}
                      </svg>
                    );
                  })()}
                </div>
              ) : (
                <div className="cycle-empty-today">
                  <span>🌡️</span>
                  <span>
                    {isEs
                      ? 'Registra tu temperatura basal matutina al menos 2 días desde el botón + para dibujar la curva.'
                      : 'Log morning BBT on at least 2 days from the + button to plot your curve.'}
                  </span>
                </div>
              )}
            </section>

            {/* Symptom Pattern Detector */}
            <section className="glass-card">
              <h2 className="card-title" style={{ marginBottom: 10 }}>
                {isEs ? 'Detección de patrones y síntomas recurrentes' : 'Recurring symptom pattern detector'}
              </h2>
              {analytics.topSymptoms.length > 0 ? (
                <div className="cycle-patterns-grid">
                  {analytics.topSymptoms.map((s) => (
                    <div key={s.id} className="cycle-pattern-item">
                      <span className="cycle-pattern-emoji">{s.meta.emoji}</span>
                      <div>
                        <strong>{s.meta.label[state.lang]}</strong>
                        <span>
                          {s.count} {isEs ? 'veces registrado' : 'times logged'}
                          {s.pmsCount > 0 &&
                            (isEs
                              ? ` · ${s.pmsCount} antes del período (SPM)`
                              : ` · ${s.pmsCount} before period (PMS)`)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="cycle-empty-today">
                  <span>✨</span>
                  <span>
                    {isEs
                      ? 'Anota tus síntomas diarios para detectar cuáles se repiten antes de tu menstruación.'
                      : 'Log daily symptoms to detect recurring premenstrual patterns.'}
                  </span>
                </div>
              )}
            </section>
          </motion.div>
        )}

        {/* ===================== SUB-TAB 4: GUÍA, ASISTENTE, PAREJAS, RECORDATORIOS Y PRIVACIDAD ===================== */}
        {cycle.onboarded && subTab === 'guide' && (
          <motion.div
            key="tab-guide"
            className="cycle-tab-stack"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
          >
            {/* Interactive Health Assistant (Step 5 of PDF) */}
            <section className="glass-card">
              <h2 className="card-title" style={{ marginBottom: 4 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                  <Stethoscope size={18} color="var(--accent)" />
                  {isEs ? 'Asistente de Salud · Evaluación Guiada' : 'Health Assistant · Guided Check'}
                </span>
              </h2>
              <p className="themes-helper-text" style={{ marginBottom: 12 }}>
                {isEs
                  ? 'Selecciona un tema para responder una evaluación rápida y recibir orientación educativa.'
                  : 'Pick a topic for a quick guided evaluation and educational guidance.'}
              </p>

              <div className="cycle-assistant-topics">
                {Object.values(GUIDED_CHECKS).map((chk) => (
                  <SpringButton
                    key={chk.id}
                    className={`cycle-topic-pill ${activeCheckId === chk.id ? 'active' : ''}`}
                    onClick={() => {
                      setActiveCheckId(chk.id);
                      setSelectedAnswerId(null);
                    }}
                  >
                    <span>{chk.emoji}</span>
                    <span>{chk.title[state.lang]}</span>
                  </SpringButton>
                ))}
              </div>

              {(() => {
                const chk = GUIDED_CHECKS[activeCheckId];
                const picked = chk.options.find((o) => o.id === selectedAnswerId);
                return (
                  <div className="cycle-assistant-box">
                    <strong>{chk.question[state.lang]}</strong>
                    <div className="cycle-assistant-options">
                      {chk.options.map((opt) => (
                        <SpringButton
                          key={opt.id}
                          className={`cycle-assistant-opt ${selectedAnswerId === opt.id ? 'active' : ''}`}
                          onClick={() => setSelectedAnswerId(opt.id)}
                        >
                          {opt.label[state.lang]}
                        </SpringButton>
                      ))}
                    </div>
                    <AnimatePresence mode="wait">
                      {picked && (
                        <motion.div
                          key={picked.id}
                          className="cycle-assistant-result"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          transition={SPRING_SNAPPY}
                        >
                          <AlertCircle size={16} />
                          <span>{picked.advice[state.lang]}</span>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })()}
            </section>

            {/* Educational Insights (Accordions with Animate UI) */}
            <section className="glass-card">
              <h2 className="card-title" style={{ marginBottom: 10 }}>
                {isEs ? 'Insights y guía hormonal por fase' : 'Hormonal Insights & Phase Guide'}
              </h2>
              <div className="cycle-accordions-stack">
                {(['menstrual', 'follicular', 'ovulatory', 'luteal']).map((pKey) => {
                  const p = PHASE_DETAILS[pKey];
                  const isNow = analytics.todayStatus.phase === pKey;
                  return (
                    <SpringAccordion
                      key={pKey}
                      defaultOpen={isNow}
                      title={`${p.title[state.lang]}${isNow ? (isEs ? ' (Tu fase hoy)' : ' (Active today)') : ''}`}
                      subtitle={p.hormones[state.lang]}
                      icon={<span className="cycle-phase-dot-lg" style={{ background: p.color }} />}
                    >
                      <p style={{ margin: 0, fontSize: '0.86rem', lineHeight: 1.5, color: 'var(--ink)' }}>
                        <strong>{isEs ? 'Recomendación práctica:' : 'Practical tip:'}</strong> {p.tip[state.lang]}
                      </p>
                    </SpringAccordion>
                  );
                })}
              </div>
            </section>

            {/* Flo for Partners (Private Summary) */}
            <section className="glass-card cycle-feature-card">
              <div className="cycle-card-head-row">
                <div>
                  <h2 className="card-title" style={{ marginBottom: 4 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                      <Users size={17} color="var(--accent)" />
                      {isEs ? 'Modo Parejas (Resumen Privado)' : 'Partner Mode (Private Summary)'}
                    </span>
                  </h2>
                  <p className="themes-helper-text">
                    {isEs
                      ? 'Comparte solo tu fase actual, ventana fértil y consejos de apoyo mediante código o resumen — nunca expone tus notas ni diario privado.'
                      : 'Share only your current phase, fertile window & support tips — private notes are never exposed.'}
                  </p>
                </div>
                <div className="cycle-partner-code-box">
                  <span>{isEs ? 'Código:' : 'Code:'}</span>
                  <strong>{cycle.partnerCode || 'FLO-SNOOPY-2027'}</strong>
                </div>
              </div>
              <div>
                <SpringButton className="btn-soft" onClick={handleCopyPartnerSummary}>
                  {partnerCopied ? <Check size={15} /> : <Copy size={15} />}
                  {partnerCopied
                    ? isEs
                      ? '¡Resumen copiado sin notas privadas!'
                      : 'Private summary copied!'
                    : isEs
                      ? 'Copiar resumen para pareja'
                      : 'Copy partner summary'}
                </SpringButton>
              </div>
            </section>

            {/* Customizable Discreet Reminders & Privacy Switches (Animate UI SpringSwitch!) */}
            <div className="grid-2">
              <section className="glass-card">
                <h2 className="card-title" style={{ marginBottom: 12 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                    <Bell size={17} color="var(--accent)" />
                    {isEs ? 'Recordatorios discretos' : 'Discreet reminders'}
                  </span>
                </h2>

                <div className="cycle-switches-list">
                  <div className="cycle-switch-row">
                    <div>
                      <strong>{isEs ? 'Inicio próximo del período' : 'Upcoming period alert'}</strong>
                      <span>
                        {isEs
                          ? `Aviso ${cycle.reminders?.periodDaysBefore || 2} días antes`
                          : `Notify ${cycle.reminders?.periodDaysBefore || 2} days before`}
                      </span>
                    </div>
                    <SpringSwitch
                      checked={Boolean(cycle.reminders?.periodSoon)}
                      onCheckedChange={(v) => onUpdateMenstrualCycle({ reminders: { periodSoon: v } })}
                      ariaLabel="Recordatorio período"
                    />
                  </div>

                  <div className="cycle-switch-row">
                    <div>
                      <strong>{isEs ? 'Ventana fértil y ovulación' : 'Fertile window & ovulation'}</strong>
                      <span>{isEs ? 'Alerta discreta al iniciar días fértiles' : 'Discreet alert on fertile days'}</span>
                    </div>
                    <SpringSwitch
                      checked={Boolean(cycle.reminders?.fertileWindow)}
                      onCheckedChange={(v) => onUpdateMenstrualCycle({ reminders: { fertileWindow: v } })}
                      activeColor="#0D9488"
                      ariaLabel="Recordatorio ventana fértil"
                    />
                  </div>

                  <div className="cycle-switch-row">
                    <div>
                      <strong>{isEs ? 'Anticonceptivo' : 'Contraceptive'}</strong>
                      <span>{isEs ? 'Píldora, anillo, parche o inyección' : 'Pill, ring, patch, or injection'}</span>
                    </div>
                    <SpringSwitch
                      checked={Boolean(cycle.reminders?.contraceptive)}
                      onCheckedChange={(v) => onUpdateMenstrualCycle({ reminders: { contraceptive: v } })}
                      ariaLabel="Recordatorio anticonceptivo"
                    />
                  </div>

                  {cycle.reminders?.contraceptive && (
                    <div className="cycle-contra-config">
                      <div className="cycle-mini-chips">
                        {CONTRACEPTIVE_OPTIONS.filter((c) => c.id && c.id !== 'iud').map((c) => (
                          <SpringButton
                            key={c.id}
                            className={`cycle-pill-opt ${cycle.reminders?.contraceptiveType === c.id ? 'active' : ''}`}
                            onClick={() => onUpdateMenstrualCycle({ reminders: { contraceptiveType: c.id } })}
                          >
                            {c.emoji} {c.label[state.lang]}
                          </SpringButton>
                        ))}
                      </div>
                      <input
                        type="time"
                        className="pill-input money-date-compact"
                        value={cycle.reminders?.contraceptiveTime || '21:00'}
                        onChange={(e) => onUpdateMenstrualCycle({ reminders: { contraceptiveTime: e.target.value } })}
                      />
                    </div>
                  )}

                  <div className="cycle-switch-row">
                    <div>
                      <strong>{isEs ? 'Hidratación diaria' : 'Daily hydration'}</strong>
                      <span>{isEs ? 'Recordatorio suave de agua' : 'Gentle water reminder'}</span>
                    </div>
                    <SpringSwitch
                      checked={Boolean(cycle.reminders?.hydration)}
                      onCheckedChange={(v) => onUpdateMenstrualCycle({ reminders: { hydration: v } })}
                      ariaLabel="Recordatorio hidratación"
                    />
                  </div>

                  <div className="cycle-switch-row">
                    <div>
                      <strong>{isEs ? 'Temperatura basal matutina (BBT)' : 'Morning BBT log'}</strong>
                      <span>{isEs ? 'Anotar al despertar' : 'Log right after waking up'}</span>
                    </div>
                    <SpringSwitch
                      checked={Boolean(cycle.reminders?.morningBbt)}
                      onCheckedChange={(v) => onUpdateMenstrualCycle({ reminders: { morningBbt: v } })}
                      ariaLabel="Recordatorio temperatura basal"
                    />
                  </div>
                </div>
              </section>

              <section className="glass-card">
                <h2 className="card-title" style={{ marginBottom: 12 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                    <Shield size={17} color="var(--accent)" />
                    {isEs ? 'Privacidad, Modo Anónimo y PIN' : 'Privacy, Anonymous Mode & PIN'}
                  </span>
                </h2>

                <div className="cycle-switches-list">
                  <div className="cycle-switch-row">
                    <div>
                      <strong>{isEs ? 'Modo Anónimo' : 'Anonymous Mode'}</strong>
                      <span>
                        {isEs
                          ? 'Desvincula tu nombre y correo en el módulo y reportes PDF'
                          : 'Hides your name & email in cycle screens and PDF reports'}
                      </span>
                    </div>
                    <SpringSwitch
                      checked={Boolean(cycle.privacy?.anonymousMode)}
                      onCheckedChange={(v) => onUpdateMenstrualCycle({ privacy: { anonymousMode: v } })}
                      thumbIconOn={<EyeOff size={11} color="var(--accent)" />}
                      ariaLabel="Modo anónimo"
                    />
                  </div>

                  <div className="cycle-switch-row">
                    <div>
                      <strong>{isEs ? 'Bloqueo con PIN (4 dígitos)' : '4-digit PIN lock'}</strong>
                      <span>
                        {isEs
                          ? 'Pide PIN al abrir la pestaña de Ciclo'
                          : 'Requires a PIN when opening the Cycle tab'}
                      </span>
                    </div>
                    <SpringSwitch
                      checked={Boolean(cycle.privacy?.pinEnabled)}
                      onCheckedChange={(v) => {
                        if (!v) {
                          onUpdateMenstrualCycle({ privacy: { pinEnabled: false, pinCode: '' } });
                          setUnlockedSession(false);
                          setNewPinDraft('');
                        } else if (/^\d{4}$/.test(cycle.privacy?.pinCode || '')) {
                          setUnlockedSession(true);
                          onUpdateMenstrualCycle({ privacy: { pinEnabled: true } });
                        } else {
                          setUnlockedSession(true);
                          onUpdateMenstrualCycle({ privacy: { pinEnabled: true, pinCode: '1234' } });
                          setNewPinDraft('1234');
                        }
                      }}
                      thumbIconOn={<Lock size={11} color="var(--accent)" />}
                      thumbIconOff={<Unlock size={11} color="#6b7280" />}
                      ariaLabel="Bloqueo PIN"
                    />
                  </div>

                  {cycle.privacy?.pinEnabled && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <p className="themes-helper-text" style={{ margin: 0 }}>
                        {cycle.privacy?.pinCode === '1234'
                          ? isEs
                            ? 'PIN temporal activo: 1234. Cámbialo por tu PIN personal de 4 dígitos.'
                            : 'Default PIN active: 1234. Change it to your personal 4-digit PIN.'
                          : isEs
                            ? 'PIN personalizado activo. Puedes cambiarlo o bloquear esta pestaña ahora.'
                            : 'Custom PIN active. You can update it or lock this tab now.'}
                      </p>
                      <div className="cycle-pin-setup-row">
                        <input
                          type="password"
                          inputMode="numeric"
                          maxLength={4}
                          className="pill-input"
                          placeholder={isEs ? 'Nuevo PIN de 4 dígitos' : 'New 4-digit PIN'}
                          value={newPinDraft}
                          onChange={(e) => setNewPinDraft(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        />
                        <SpringButton
                          className="btn-primary"
                          disabled={newPinDraft.length !== 4}
                          onClick={() => {
                            onUpdateMenstrualCycle({ privacy: { pinEnabled: true, pinCode: newPinDraft } });
                            setUnlockedSession(true);
                            setPinSavedMsg(true);
                            setTimeout(() => setPinSavedMsg(false), 2000);
                          }}
                        >
                          {pinSavedMsg ? (isEs ? '¡PIN guardado!' : 'Saved!') : isEs ? 'Guardar PIN' : 'Save PIN'}
                        </SpringButton>
                        <SpringButton
                          className="btn-soft"
                          onClick={() => {
                            setPinEntry('');
                            setPinError(false);
                            setUnlockedSession(false);
                          }}
                        >
                          <Lock size={14} />
                          {isEs ? 'Bloquear' : 'Lock now'}
                        </SpringButton>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            </div>

            {/* Reset Menstrual Cycle to Zero (Clean Fresh Start) */}
            <section className="glass-card cycle-reset-card">
              <div className="cycle-card-head-row" style={{ marginBottom: 0 }}>
                <div>
                  <h2 className="card-title" style={{ marginBottom: 4 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                      <RotateCcw size={17} color="#B8234A" />
                      {isEs ? 'Reiniciar Ciclo Menstrual' : 'Reset Menstrual Cycle'}
                    </span>
                  </h2>
                  <p className="themes-helper-text">
                    {isEs
                      ? 'Borra todas las fechas de período, registros diarios, síntomas, curva BBT y PIN para volver al inicio desde cero.'
                      : 'Clears all period dates, daily logs, symptoms, BBT curve, and PIN to start fresh from zero.'}
                  </p>
                </div>

                {!confirmResetOpen ? (
                  <SpringButton
                    id="btn-cycle-reset"
                    className="btn-soft cycle-reset-trigger-btn"
                    onClick={() => setConfirmResetOpen(true)}
                  >
                    <RotateCcw size={15} />
                    {isEs ? 'Reiniciar desde cero' : 'Reset to zero'}
                  </SpringButton>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <SpringButton className="btn-soft" onClick={() => setConfirmResetOpen(false)}>
                      {isEs ? 'Cancelar' : 'Cancel'}
                    </SpringButton>
                    <SpringButton
                      id="btn-cycle-reset-confirm"
                      className="btn-primary cycle-reset-danger-btn"
                      onClick={handleConfirmResetCycle}
                    >
                      <RotateCcw size={15} />
                      {isEs ? 'Sí, borrar y reiniciar' : 'Yes, clear & reset'}
                    </SpringButton>
                  </div>
                )}
              </div>
            </section>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===================== FLO `+` QUICK DAILY LOG SHEET (ANIMATE UI SPRING MODAL) ===================== */}
      <SpringModal
        open={logModalOpen}
        onClose={() => setLogModalOpen(false)}
        variant="sheet"
        ariaLabel={isEs ? 'Registro diario de ciclo' : 'Daily cycle log'}
      >
        <div className="cycle-sheet-head">
          <div>
            <h2>{isEs ? `Registro diario · ${logDate}` : `Daily log · ${logDate}`}</h2>
            <p className="themes-helper-text">
              {isEs
                ? 'Toca los chips para guardar automáticamente (sin desplegables).'
                : 'Tap chips to auto-save instantly.'}
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
              type="date"
              className="pill-input money-date-compact"
              value={logDate}
              onChange={(e) => {
                if (e.target.value) {
                  setLogDate(e.target.value);
                  syncBiometricDraftsForDate(e.target.value);
                }
              }}
            />
            <SpringButton className="icon-mini-btn" onClick={() => setLogModalOpen(false)} aria-label="Cerrar">
              <X size={18} />
            </SpringButton>
          </div>
        </div>

        <div className="cycle-sheet-scroll">
          {/* 1. Intensidad del flujo menstrual */}
          <div className="cycle-log-block">
            <span className="money-visual-label">{isEs ? 'Intensidad del flujo menstrual' : 'Menstrual flow intensity'}</span>
            <div className="cycle-chip-wrap">
              {FLOW_LEVELS.map((fl) => {
                const active = (activeLog.flow || 'none') === fl.id;
                return (
                  <SpringButton
                    key={fl.id}
                    className={`cycle-log-chip ${active ? 'active is-period' : ''}`}
                    onClick={() => onUpdateCycleDailyLog(logDate, { flow: fl.id })}
                  >
                    <span>{fl.emoji}</span>
                    <span>{fl.label[state.lang]}</span>
                  </SpringButton>
                );
              })}
            </div>
          </div>

          {/* 2. Síntomas físicos */}
          <div className="cycle-log-block">
            <span className="money-visual-label">{isEs ? 'Síntomas físicos' : 'Physical symptoms'}</span>
            <div className="cycle-chip-wrap">
              {PHYSICAL_SYMPTOMS.map((sym) => {
                const active = (activeLog.symptoms || []).includes(sym.id);
                return (
                  <SpringButton
                    key={sym.id}
                    className={`cycle-log-chip ${active ? 'active' : ''}`}
                    onClick={() => handleToggleArrayItem('symptoms', sym.id)}
                  >
                    <span>{sym.emoji}</span>
                    <span>{sym.label[state.lang]}</span>
                  </SpringButton>
                );
              })}
            </div>
          </div>

          {/* 3. Estado de ánimo */}
          <div className="cycle-log-block">
            <span className="money-visual-label">{isEs ? 'Estado de ánimo' : 'Mood'}</span>
            <div className="cycle-chip-wrap">
              {CYCLE_MOODS.map((m) => {
                const active = (activeLog.moods || []).includes(m.id);
                return (
                  <SpringButton
                    key={m.id}
                    className={`cycle-log-chip ${active ? 'active is-mood' : ''}`}
                    onClick={() => handleToggleArrayItem('moods', m.id)}
                  >
                    <span>{m.emoji}</span>
                    <span>{m.label[state.lang]}</span>
                  </SpringButton>
                );
              })}
            </div>
          </div>

          {/* 4. Flujo cervical */}
          <div className="cycle-log-block">
            <span className="money-visual-label">{isEs ? 'Flujo cervical' : 'Cervical fluid'}</span>
            <div className="cycle-chip-wrap">
              {CERVICAL_FLUID_OPTIONS.map((cf) => {
                const active = activeLog.cervicalFluid === cf.id;
                return (
                  <SpringButton
                    key={cf.id}
                    className={`cycle-log-chip ${active ? 'active is-fertile' : ''}`}
                    onClick={() =>
                      onUpdateCycleDailyLog(logDate, { cervicalFluid: active ? '' : cf.id })
                    }
                  >
                    <span>{cf.emoji}</span>
                    <span>{cf.label[state.lang]}</span>
                  </SpringButton>
                );
              })}
            </div>
          </div>

          {/* 5. Test de Ovulación (LH) */}
          <div className="cycle-log-block">
            <span className="money-visual-label">{isEs ? 'Test de ovulación (LH)' : 'Ovulation test (LH)'}</span>
            <div className="cycle-chip-wrap">
              {OVULATION_TEST_OPTIONS.map((ov) => {
                const active = (activeLog.ovulationTest || '') === ov.id;
                return (
                  <SpringButton
                    key={ov.id || 'none'}
                    className={`cycle-log-chip ${active ? 'active is-fertile' : ''}`}
                    onClick={() => onUpdateCycleDailyLog(logDate, { ovulationTest: ov.id })}
                  >
                    <span>{ov.emoji}</span>
                    <span>{ov.label[state.lang]}</span>
                  </SpringButton>
                );
              })}
            </div>
          </div>

          {/* 6. Actividad sexual & Anticonceptivos */}
          <div className="cycle-log-two-col">
            <div className="cycle-log-block">
              <span className="money-visual-label">{isEs ? 'Actividad sexual' : 'Sexual activity'}</span>
              <div className="cycle-chip-wrap">
                {SEX_ACTIVITY_OPTIONS.map((sx) => {
                  const active = (activeLog.sexActivity || '') === sx.id;
                  return (
                    <SpringButton
                      key={sx.id || 'none'}
                      className={`cycle-log-chip ${active ? 'active' : ''}`}
                      onClick={() => onUpdateCycleDailyLog(logDate, { sexActivity: sx.id })}
                    >
                      <span>{sx.emoji}</span>
                      <span>{sx.label[state.lang]}</span>
                    </SpringButton>
                  );
                })}
              </div>
            </div>

            <div className="cycle-log-block">
              <span className="money-visual-label">{isEs ? 'Uso de anticonceptivos' : 'Contraceptive used'}</span>
              <div className="cycle-chip-wrap">
                {CONTRACEPTIVE_OPTIONS.map((ct) => {
                  const active = (activeLog.contraceptive || '') === ct.id;
                  return (
                    <SpringButton
                      key={ct.id || 'none'}
                      className={`cycle-log-chip ${active ? 'active' : ''}`}
                      onClick={() => onUpdateCycleDailyLog(logDate, { contraceptive: ct.id })}
                    >
                      <span>{ct.emoji}</span>
                      <span>{ct.label[state.lang]}</span>
                    </SpringButton>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 7. Biometría y hábitos: Sueño, Agua, Peso, Temperatura Basal (BBT) */}
          <div className="cycle-log-block">
            <span className="money-visual-label">
              {isEs ? 'Sueño, agua, peso y temperatura basal (BBT)' : 'Sleep, water, weight & basal body temperature'}
            </span>
            <div className="cycle-biometrics-grid">
              <label>
                <span>😴 {isEs ? 'Sueño (h)' : 'Sleep (h)'}</span>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="24"
                  className="pill-input"
                  placeholder="7.5"
                  value={activeLog.sleepHours ?? ''}
                  onChange={(e) =>
                    onUpdateCycleDailyLog(logDate, {
                      sleepHours: e.target.value === '' ? null : parseFloat(e.target.value),
                    })
                  }
                />
              </label>

              <label>
                <span>💧 {isEs ? 'Agua (vasos)' : 'Water (cups)'}</span>
                <input
                  type="number"
                  min="0"
                  max="30"
                  className="pill-input"
                  placeholder="8"
                  value={activeLog.waterGlasses ?? ''}
                  onChange={(e) =>
                    onUpdateCycleDailyLog(logDate, {
                      waterGlasses: e.target.value === '' ? null : parseInt(e.target.value, 10),
                    })
                  }
                />
              </label>

              <label>
                <span>⚖️ {isEs ? 'Peso (kg)' : 'Weight (kg)'}</span>
                <input
                  type="number"
                  step="0.1"
                  min="20"
                  max="250"
                  className="pill-input"
                  placeholder="58.5"
                  value={weightDraft}
                  onChange={(e) => {
                    const raw = e.target.value;
                    setWeightDraft(raw);
                    if (raw === '') {
                      onUpdateCycleDailyLog(logDate, { weightKg: null });
                    } else {
                      const num = parseFloat(raw);
                      if (!Number.isNaN(num) && num >= 20 && num <= 250) {
                        onUpdateCycleDailyLog(logDate, { weightKg: num });
                      }
                    }
                  }}
                  onBlur={() => {
                    if (weightDraft === '') return;
                    const num = parseFloat(weightDraft);
                    if (Number.isNaN(num)) {
                      setWeightDraft(activeLog.weightKg != null ? String(activeLog.weightKg) : '');
                    } else {
                      const clamped = Math.max(20, Math.min(250, num));
                      setWeightDraft(String(clamped));
                      onUpdateCycleDailyLog(logDate, { weightKg: clamped });
                    }
                  }}
                />
              </label>

              <label>
                <span>🌡️ {isEs ? 'Temp. basal (°C)' : 'BBT (°C)'}</span>
                <input
                  type="number"
                  step="0.05"
                  min="34"
                  max="42"
                  className="pill-input"
                  placeholder="36.55"
                  value={bbtDraft}
                  onChange={(e) => {
                    const raw = e.target.value;
                    setBbtDraft(raw);
                    if (raw === '') {
                      onUpdateCycleDailyLog(logDate, { bbt: null });
                    } else {
                      const num = parseFloat(raw);
                      if (!Number.isNaN(num) && num >= 34 && num <= 42) {
                        onUpdateCycleDailyLog(logDate, { bbt: num });
                      }
                    }
                  }}
                  onBlur={() => {
                    if (bbtDraft === '') return;
                    const num = parseFloat(bbtDraft);
                    if (Number.isNaN(num)) {
                      setBbtDraft(activeLog.bbt != null ? String(activeLog.bbt) : '');
                    } else {
                      const clamped = Math.max(34, Math.min(42, num));
                      setBbtDraft(String(clamped));
                      onUpdateCycleDailyLog(logDate, { bbt: clamped });
                    }
                  }}
                />
              </label>
            </div>
          </div>

          {/* 8. Nota privada */}
          <div className="cycle-log-block">
            <span className="money-visual-label">{isEs ? 'Nota privada del día' : 'Private daily note'}</span>
            <textarea
              className="soft-textarea"
              style={{ minHeight: 74 }}
              placeholder={isEs ? 'Escribe cómo te sentiste hoy (nunca se comparte en Modo Parejas)...' : 'How did you feel today (never shared in Partner Mode)...'}
              value={activeLog.note || ''}
              onChange={(e) => onUpdateCycleDailyLog(logDate, { note: e.target.value })}
            />
          </div>
        </div>

        <div className="cycle-sheet-footer">
          <SpringButton className="btn-primary" onClick={() => setLogModalOpen(false)}>
            <Check size={16} />
            {isEs ? 'Listo, guardado' : 'Done, saved'}
          </SpringButton>
        </div>
      </SpringModal>
    </div>
  );
}
