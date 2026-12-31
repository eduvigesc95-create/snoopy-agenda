import {
  getPushEnv,
  configureWebPush,
  verifyDeliverySignature,
  buildCanonicalSignString,
} from './_pushLib.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const env = getPushEnv();
  if (!env.vapidReady) {
    return res.status(503).json({ error: 'VAPID_NOT_CONFIGURED' });
  }

  try {
    const parsed = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const { subscription, title, body, url = '/', tag = 'snoopy-reminder' } = parsed;
    const sig = req.headers['x-snoopy-sig'];

    if (!subscription || !subscription.endpoint) {
      return res.status(400).json({ error: 'Missing subscription' });
    }

    const canonical = buildCanonicalSignString({
      endpoint: subscription.endpoint,
      title: title || '🐾 Recordatorio Snoopy',
      body: body || '',
      tag,
    });

    if (!verifyDeliverySignature(canonical, sig, env.privateKey)) {
      return res.status(401).json({ error: 'Invalid signature' });
    }

    const webpush = configureWebPush();
    await webpush.sendNotification(
      subscription,
      JSON.stringify({
        title: title || '🐾 Recordatorio Snoopy',
        body: body || '',
        url,
        tag,
      })
    );

    return res.status(200).json({ ok: true });
  } catch (err) {
    const statusCode = err?.statusCode || 500;
    // If subscription expired (404/410), return 200 so QStash does not retry endlessly
    if (statusCode === 404 || statusCode === 410) {
      return res.status(200).json({ ok: false, expired: true });
    }
    return res.status(500).json({ error: err?.message || 'Push delivery failed' });
  }
}
