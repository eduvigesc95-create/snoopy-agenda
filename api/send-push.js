import { configureWebPush } from './_pushLib.js';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const webpush = configureWebPush();
    const { subscription, title, body, url = '/', tag = 'snoopy-push', delaySeconds = 0 } = req.body || {};

    if (!subscription || !subscription.endpoint) {
      return res.status(400).json({ error: 'Missing push subscription' });
    }

    // Allow a short 0–15s delay so users can tap "Test with app closed", lock their phone, and verify real background delivery
    const safeDelay = Math.max(0, Math.min(15, Number(delaySeconds) || 0));
    if (safeDelay > 0) {
      await sleep(safeDelay * 1000);
    }

    const payload = JSON.stringify({
      title: title || '🐾 Recordatorio Snoopy',
      body: body || '¡Tu notificación en segundo plano funciona perfecto!',
      url,
      tag,
    });

    await webpush.sendNotification(subscription, payload);
    return res.status(200).json({ ok: true });
  } catch (err) {
    if (err?.message === 'VAPID_NOT_CONFIGURED') {
      return res.status(503).json({ error: 'VAPID_NOT_CONFIGURED' });
    }
    const statusCode = err?.statusCode || 500;
    return res.status(statusCode >= 400 && statusCode < 600 ? statusCode : 500).json({
      error: err?.message || 'Push delivery failed',
      expired: statusCode === 404 || statusCode === 410,
    });
  }
}
