const PUSH_SUB_KEY = 'snoopy_push_sub_v1';

export function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function fetchPushConfig() {
  try {
    const res = await fetch('/api/push-config', { cache: 'no-store' });
    if (!res.ok) return { vapidReady: false, scheduledReady: false, vapidPublicKey: null };
    return await res.json();
  } catch {
    return { vapidReady: false, scheduledReady: false, vapidPublicKey: null };
  }
}

export async function ensurePushSubscription(swReg, vapidPublicKey) {
  if (!swReg || !('pushManager' in swReg) || !vapidPublicKey) return null;
  try {
    let sub = await swReg.pushManager.getSubscription();
    if (!sub) {
      sub = await swReg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
      });
    }
    const json = sub.toJSON();
    localStorage.setItem(PUSH_SUB_KEY, JSON.stringify(json));
    return json;
  } catch {
    return null;
  }
}

export function getSavedPushSubscription() {
  try {
    const raw = localStorage.getItem(PUSH_SUB_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function computeDeliverAtMs(dateKey, time, minutesBefore = 0) {
  if (!dateKey || !time) return null;
  const [y, m, d] = dateKey.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  if ([y, m, d, hh, mm].some((n) => Number.isNaN(n))) return null;
  const dt = new Date(y, m - 1, d, hh, mm, 0, 0);
  return dt.getTime() - Number(minutesBefore || 0) * 60 * 1000;
}

export async function scheduleBackgroundPush({ subscription, deliverAt, title, body, tag }) {
  if (!subscription || !deliverAt) return { ok: false };
  try {
    const res = await fetch('/api/schedule-push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subscription, deliverAt, title, body, tag, url: '/' }),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, ...data };
  } catch {
    return { ok: false };
  }
}

export async function sendTestBackgroundPush({ subscription, title, body, delaySeconds = 10 }) {
  if (!subscription) return { ok: false };
  try {
    const res = await fetch('/api/send-push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscription,
        title,
        body,
        delaySeconds,
        tag: `snoopy-bg-test-${Date.now()}`,
        url: '/',
      }),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, ...data };
  } catch {
    return { ok: false };
  }
}

export async function cancelBackgroundPush(messageId) {
  if (!messageId) return;
  try {
    await fetch('/api/cancel-push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messageId }),
    });
  } catch {
    // ignore cleanup error
  }
}
