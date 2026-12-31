import { useState, useEffect, useCallback, useRef } from 'react';
import { formatDateKey, getDayRecord } from '../store/useAgendaStore';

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
  const swRegRef = useRef(null);

  // Register Service Worker immediately so Android Chrome & iOS PWAs can display OS notifications
  useEffect(() => {
    let active = true;
    getServiceWorkerRegistration().then((reg) => {
      if (active && reg) {
        swRegRef.current = reg;
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const flashStatus = useCallback((msg) => {
    setStatusMessage(msg);
    setTimeout(() => {
      setStatusMessage((curr) => (curr === msg ? '' : curr));
    }, 5000);
  }, []);

  const requestPermission = useCallback(async () => {
    if (isIosInstallNeeded) {
      flashStatus(
        lang === 'es'
          ? 'En iPhone: toca Compartir → "Agregar a pantalla de inicio" y abre la app desde ahí para activar notificaciones.'
          : 'On iPhone: tap Share → "Add to Home Screen" and open the app from there to enable notifications.'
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
        swRegRef.current = await getServiceWorkerRegistration();
        flashStatus(
          lang === 'es'
            ? '¡Listo! Notificaciones del teléfono activadas.'
            : 'Phone notifications enabled!'
        );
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
  }, [flashStatus, isIosInstallNeeded, lang]);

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

      // Android Chrome & iOS Safari PWA REQUIRE ServiceWorkerRegistration.showNotification()!
      try {
        const reg = swRegRef.current || (await getServiceWorkerRegistration());
        if (reg && typeof reg.showNotification === 'function') {
          swRegRef.current = reg;
          await reg.showNotification(titlePrefix, options);
          return true;
        }
      } catch {
        // fall through to Window Notification fallback
      }

      // Desktop fallback if Service Worker isn't active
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
          ? 'Las notificaciones del sistema están bloqueadas en tu navegador. Actívalas en Ajustes del sitio.'
          : 'System notifications are blocked in your browser. Enable them in Site Settings.'
      );
    }
  }, [flashStatus, isIosInstallNeeded, lang, requestPermission, showNotification]);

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
          showNotification({
            dateKey: todayKey,
            todoId: todo.id,
            text: todo.text,
            notes: todo.notes,
            time: todo.time,
          });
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
    requestPermission,
    dismissToast,
    triggerTestReminder,
  };
}
