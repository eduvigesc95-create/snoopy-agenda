import { useState, useEffect, useCallback } from 'react';
import { formatDateKey, getDayRecord } from '../store/useAgendaStore';
import { SPRITES } from '../assets/sprites';

function playGentleChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [587.33, 880.0]; // D5 -> A5 warm bell chime
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.14 + 0.03);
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

export function getNotificationPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export function useReminders({ days, enabled, lang, onMarkFired }) {
  const [permission, setPermission] = useState(() => getNotificationPermission());
  const [activeToasts, setActiveToasts] = useState([]);

  const requestPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermission('unsupported');
      return 'unsupported';
    }
    try {
      const res = await Notification.requestPermission();
      setPermission(res);
      return res;
    } catch {
      return getNotificationPermission();
    }
  }, []);

  const showNotification = useCallback(
    (payload) => {
      const toastId = `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setActiveToasts((prev) => [{ ...payload, toastId }, ...prev].slice(0, 4));
      playGentleChime();

      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
        try {
          const titlePrefix = lang === 'es' ? '🐾 Recordatorio Snoopy' : '🐾 Snoopy Reminder';
          const bodyParts = [payload.text];
          if (payload.time) bodyParts.push(`🕒 ${payload.time}`);
          if (payload.notes) bodyParts.push(payload.notes);
          new Notification(titlePrefix, {
            body: bodyParts.join(' · '),
            icon: SPRITES.heart,
          });
        } catch {
          // ignore notification error
        }
      }
    },
    [lang]
  );

  const dismissToast = useCallback((toastId) => {
    setActiveToasts((prev) => prev.filter((item) => item.toastId !== toastId));
  }, []);

  const triggerTestReminder = useCallback(() => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    showNotification({
      dateKey: formatDateKey(now),
      todoId: null,
      text:
        lang === 'es'
          ? '¡Así se verán tus recordatorios de Snoopy!'
          : 'This is how your Snoopy reminders will appear!',
      notes:
        lang === 'es'
          ? 'Cada tarea que marques hará subir a Snoopy en la montaña.'
          : 'Every task you check off moves Snoopy up the mountain.',
      time: `${hh}:${mm}`,
      isTest: true,
    });
  }, [lang, showNotification]);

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
        // Trigger within a 15-minute window once reached
        if (nowMins >= targetMins && nowMins <= targetMins + 15) {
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
    const interval = setInterval(checkDueReminders, 15000);
    return () => clearInterval(interval);
  }, [days, enabled, onMarkFired, showNotification]);

  return {
    permission,
    activeToasts,
    requestPermission,
    dismissToast,
    triggerTestReminder,
  };
}
