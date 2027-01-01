import { useState, useEffect, useCallback, useRef } from 'react';
import { formatDateKey, getDayRecord } from '../store/useAgendaStore';
import {
  fetchPushConfig,
  ensurePushSubscription,
  getSavedPushSubscription,
  computeDeliverAtMs,
  scheduleBackgroundPush,
  sendTestBackgroundPush,
  cancelBackgroundPush,
} from '../utils/pushClient';

function playGentleChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [587.33, 880.0];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.48);
    });
  } catch {
    // ignore autoplay restriction
  }
}

function detectIosNonStandalone() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!isIos) return false;
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)')?.matches || window.navigator.standalone === true;
  return !isStandalone;
}

export function getNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

async function getServiceWorkerRegistration() {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  try {
    let reg = await navigator.serviceWorker.getRegistration('/');
    if (!reg) {
      reg = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    }
    const readyReg = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise((resolve) => setTimeout(() => resolve(reg), 2500)),
    ]);
    return readyReg || reg;
  } catch {
    return null;
  }
}

export function useReminders({ days, enabled, lang, onMarkFired }) {
  const [permission, setPermission] = useState(() => getNotificationPermission());
  const [activeToasts, setActiveToasts] = useState([]);
  const [statusMessage, setStatusMessage] = useState('');
  const [isIosInstallNeeded] = useState(() => detectIosNonStandalone());
  const [pushConfig, setPushConfig] = useState({
    vapidReady: false,
    scheduledReady: false,
    vapidPublicKey: null,
  });
  const [pushSubscription, setPushSubscription] = useState(() => getSavedPushSubscription());
  const [bgTestPending, setBgTestPending] = useState(false);

  const swRegRef = useRef(null);

  const flashStatus = useCallback((msg) => {
    setStatusMessage(msg);
    setTimeout(() => {
      setStatusMessage((curr) => (curr === msg ? '' : curr));
    }, 7000);
  }, []);

  // Register Service Worker & fetch Vercel Web Push config
  useEffect(() => {
    let active = true;
    Promise.all([getServiceWorkerRegistration(), fetchPushConfig()]).then(async ([reg, cfg]) => {
      if (!active) return;
      if (reg) swRegRef.current = reg;
      setPushConfig(cfg);
      if (reg && cfg.vapidReady && cfg.vapidPublicKey && getNotificationPermission() === 'granted') {
        const sub = await ensurePushSubscription(reg, cfg.vapidPublicKey);
        if (active && sub) setPushSubscription(sub);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const ensureSubscriptionNow = useCallback(async () => {
    const reg = swRegRef.current || (await getServiceWorkerRegistration());
    if (reg) swRegRef.current = reg;
    let cfg = pushConfig;
    if (!cfg.vapidPublicKey) {
      cfg = await fetchPushConfig();
      setPushConfig(cfg);
    }
    if (!reg || !cfg.vapidReady || !cfg.vapidPublicKey) return null;
    const sub = await ensurePushSubscription(reg, cfg.vapidPublicKey);
    if (sub) setPushSubscription(sub);
    return sub;
  }, [pushConfig]);

  const requestPermission = useCallback(async () => {
    if (isIosInstallNeeded) {
      flashStatus(
        lang === 'es'
          ? 'En iPhone: toca Compartir → "Agregar a pantalla de inicio" y abre la app desde ahí para recibir notificaciones incluso cerrada.'
          : 'On iPhone: tap Share → "Add to Home Screen" and open the app from there for background notifications.'
      );
      return 'unsupported';
    }
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermission('unsupported');
      return 'unsupported';
    }
    try {
      const res = await Notification.requestPermission();
      setPermission(res);
      if (res === 'granted') {
        const sub = await ensureSubscriptionNow();
        if (sub) {
          flashStatus(
            lang === 'es'
              ? '¡Notificaciones en segundo plano activadas en este teléfono!'
              : 'Background phone notifications enabled!'
          );
        } else {
          flashStatus(
            lang === 'es'
              ? 'Notificaciones activadas en tu teléfono.'
              : 'Phone notifications enabled!'
          );
        }
      } else if (res === 'denied') {
        flashStatus(
          lang === 'es'
            ? 'Permiso bloqueado. Actívalo en el candado/ajustes de tu navegador para este sitio.'
            : 'Permission blocked. Enable notifications in your browser site settings.'
        );
      }
      return res;
    } catch {
      return getNotificationPermission();
    }
  }, [ensureSubscriptionNow, flashStatus, isIosInstallNeeded, lang]);

  const sendSystemNotification = useCallback(
    async (payload) => {
      const perm = getNotificationPermission();
      if (perm !== 'granted') return false;

      const titlePrefix = lang === 'es' ? '🐾 Recordatorio Snoopy' : '🐾 Snoopy Reminder';
      const bodyParts = [payload.text];
      if (payload.time) bodyParts.push(`🕒 ${payload.time}`);
      if (payload.notes) bodyParts.push(payload.notes);
      const body = bodyParts.join(' · ');

      const options = {
        body,
        icon: '/icon-192.png',
        badge: '/icon-192.png',
        vibrate: [220, 100, 220],
        tag: payload.todoId ? `snoopy-task-${payload.todoId}` : `snoopy-test-${Date.now()}`,
        renotify: true,
        requireInteraction: true,
        data: { url: '/' },
      };

      try {
        const reg = swRegRef.current || (await getServiceWorkerRegistration());
        if (reg && typeof reg.showNotification === 'function') {
          swRegRef.current = reg;
          await reg.showNotification(titlePrefix, options);
          return true;
        }
      } catch {
        // fallback below
      }

      try {
        if (typeof window !== 'undefined' && 'Notification' in window) {
          new Notification(titlePrefix, options);
          return true;
        }
      } catch {
        return false;
      }
      return false;
    },
    [lang]
  );

  const showNotification = useCallback(
    async (payload) => {
      const toastId = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setActiveToasts((prev) => [{ ...payload, toastId }, ...prev].slice(0, 4));
      playGentleChime();
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate([180, 80, 180]);
        } catch {
          // ignore
        }
      }
      return sendSystemNotification(payload);
    },
    [sendSystemNotification]
  );

  const dismissToast = useCallback((toastId) => {
    setActiveToasts((prev) => prev.filter((item) => item.toastId !== toastId));
  }, []);

  // Schedule a real background Web Push via Vercel + QStash so it arrives even when app is closed!
  const scheduleTaskPush = useCallback(
    async (dateKey, todo) => {
      if (!todo || !todo.reminder || !todo.time) return null;
      const deliverAt = computeDeliverAtMs(dateKey, todo.time, todo.reminderMinutesBefore);
      if (!deliverAt || deliverAt < Date.now() - 60000) return null;

      let sub = pushSubscription;
      if (!sub && getNotificationPermission() === 'granted') {
        sub = await ensureSubscriptionNow();
      }
      if (!sub) return null;

      const title = lang === 'es' ? '🐾 Recordatorio Snoopy' : '🐾 Snoopy Reminder';
      const bodyParts = [todo.text];
      if (todo.time) bodyParts.push(`🕒 ${todo.time}`);
      if (todo.notes) bodyParts.push(todo.notes);

      const res = await scheduleBackgroundPush({
        subscription: sub,
        deliverAt,
        title,
        body: bodyParts.join(' · '),
        tag: `snoopy-task-${todo.id}`,
      });

      if (res.ok && res.scheduled) {
        flashStatus(
          lang === 'es'
            ? '🔔 Recordatorio programado en segundo plano (llegará aunque cierres la app).'
            : '🔔 Background reminder scheduled (will arrive even if app is closed).'
        );
        return res.messageId || null;
      }
      return null;
    },
    [ensureSubscriptionNow, flashStatus, lang, pushSubscription]
  );

  const cancelTaskPush = useCallback(async (messageId) => {
    if (!messageId) return;
    await cancelBackgroundPush(messageId);
  }, []);

  const triggerTestReminder = useCallback(async () => {
    let currentPerm = getNotificationPermission();
    if (currentPerm === 'default' && !isIosInstallNeeded) {
      currentPerm = await requestPermission();
    }

    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');

    const sentNative = await showNotification({
      dateKey: formatDateKey(now),
      todoId: null,
      text:
        lang === 'es'
          ? '¡Así llegan tus recordatorios de Snoopy a tu teléfono!'
          : 'This is how Snoopy reminders arrive on your phone!',
      notes:
        lang === 'es'
          ? 'Toca la notificación para volver a tu checklist.'
          : 'Tap the notification to jump right back to your checklist.',
      time: `${hh}:${mm}`,
      isTest: true,
    });

    if (sentNative) {
      flashStatus(
        lang === 'es'
          ? '¡Notificación enviada a la barra de tu teléfono!'
          : 'System notification sent to your device!'
      );
    } else if (isIosInstallNeeded) {
      flashStatus(
        lang === 'es'
          ? 'En iPhone, agrega la agenda a tu Pantalla de Inicio (Compartir → Agregar a pantalla de inicio) para recibir notificaciones del sistema.'
          : 'On iPhone, add this app to your Home Screen (Share → Add to Home Screen) to receive native notifications.'
      );
    } else if (currentPerm === 'denied') {
      flashStatus(
        lang === 'es'
          ? 'Las notificaciones están bloqueadas en tu navegador. Actívalas en Ajustes del sitio.'
          : 'System notifications are blocked in your browser. Enable them in Site Settings.'
      );
    }
  }, [flashStatus, isIosInstallNeeded, lang, requestPermission, showNotification]);

  // Test Push after 10 seconds so the user can close the app / lock phone and verify real background delivery!
  const triggerClosedAppTest = useCallback(async () => {
    if (isIosInstallNeeded) {
      flashStatus(
        lang === 'es'
          ? 'En iPhone, primero agrégala a tu Pantalla de Inicio (Compartir → Agregar a pantalla de inicio) y ábrela desde ahí.'
          : 'On iPhone, add this app to your Home Screen first and open it from there.'
      );
      return;
    }

    let currentPerm = getNotificationPermission();
    if (currentPerm === 'default') {
      currentPerm = await requestPermission();
    }
    if (currentPerm !== 'granted') {
      flashStatus(
        lang === 'es'
          ? 'Permite las notificaciones primero para probar el envío con la app cerrada.'
          : 'Please allow notifications first to test closed-app delivery.'
      );
      return;
    }

    const sub = pushSubscription || (await ensureSubscriptionNow());
    if (!sub) {
      // Fallback to immediate local test if VAPID keys are not yet configured in Vercel
      await triggerTestReminder();
      return;
    }

    setBgTestPending(true);
    flashStatus(
      lang === 'es'
        ? '⏳ ¡Cierra la página o bloquea tu tlf ahora! Te llegará una notificación Push en 10 segundos...'
        : '⏳ Close the app or lock your phone now! A real Push notification will arrive in 10 seconds...'
    );

    try {
      const res = await sendTestBackgroundPush({
        subscription: sub,
        title: lang === 'es' ? '🐾 ¡Snoopy te avisa en segundo plano!' : '🐾 Snoopy Background Alert!',
        body:
          lang === 'es'
            ? '¡Funcionó! Esta notificación llegó desde el servidor aunque cerraste la app.'
            : 'It worked! This notification arrived from the server even while the app was closed.',
        delaySeconds: 10,
      });
      if (!res.ok) {
        flashStatus(
          lang === 'es'
            ? 'No se pudo enviar el Push de prueba. Verifica las variables VAPID en Vercel.'
            : 'Could not send background push test. Check VAPID env vars on Vercel.'
        );
      }
    } finally {
      setBgTestPending(false);
    }
  }, [ensureSubscriptionNow, flashStatus, isIosInstallNeeded, lang, pushSubscription, requestPermission, triggerTestReminder]);

  // Foreground local fallback check (in case user hasn't configured QStash yet or has app open)
  useEffect(() => {
    if (!enabled) return undefined;

    const checkDueReminders = () => {
      const now = new Date();
      const todayKey = formatDateKey(now);
      const rec = getDayRecord(days, todayKey);
      const nowMins = now.getHours() * 60 + now.getMinutes();

      rec.todos.forEach((todo) => {
        if (!todo.reminder || todo.done || todo.reminderFired || !todo.time) return;
        const [hStr, mStr] = todo.time.split(':');
        const h = Number(hStr);
        const m = Number(mStr);
        if (Number.isNaN(h) || Number.isNaN(m)) return;

        const targetMins = h * 60 + m - Number(todo.reminderMinutesBefore || 0);
        if (nowMins >= targetMins && nowMins <= targetMins + 30) {
          onMarkFired(todayKey, todo.id);
          // Avoid duplicate OS popup if QStash already scheduled background push for this task, still show in-app toast
          if (todo.pushMessageId) {
            const toastId = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
            setActiveToasts((prev) =>
              [
                { dateKey: todayKey, todoId: todo.id, text: todo.text, notes: todo.notes, time: todo.time, toastId },
                ...prev,
              ].slice(0, 4)
            );
            playGentleChime();
          } else {
            showNotification({
              dateKey: todayKey,
              todoId: todo.id,
              text: todo.text,
              notes: todo.notes,
              time: todo.time,
            });
          }
        }
      });
    };

    checkDueReminders();
    const interval = setInterval(checkDueReminders, 10000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        setPermission(getNotificationPermission());
        checkDueReminders();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [days, enabled, onMarkFired, showNotification]);

  return {
    permission,
    isIosInstallNeeded,
    statusMessage,
    activeToasts,
    pushReady: Boolean(pushConfig.vapidReady && pushSubscription && permission === 'granted'),
    vapidConfigured: pushConfig.vapidReady,
    scheduledReady: pushConfig.scheduledReady,
    bgTestPending,
    requestPermission,
    dismissToast,
    triggerTestReminder,
    triggerClosedAppTest,
    scheduleTaskPush,
    cancelTaskPush,
  };
}
