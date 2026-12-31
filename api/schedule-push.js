import {
  getPushEnv,
  signDeliveryPayload,
  buildCanonicalSignString,
  getPublicOrigin,
  configureWebPush,
} from './_pushLib.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const env = getPushEnv();
  if (!env.vapidReady) {
    return res.status(503).json({ error: 'VAPID_NOT_CONFIGURED' });
  }

  const { subscription, deliverAt, title, body, url = '/', tag = 'snoopy-reminder' } = req.body || {};
  if (!subscription || !subscription.endpoint || !deliverAt) {
    return res.status(400).json({ error: 'Missing subscription or deliverAt' });
  }

  const deliverMs = typeof deliverAt === 'number' ? deliverAt : Date.parse(deliverAt);
  if (Number.isNaN(deliverMs)) {
    return res.status(400).json({ error: 'Invalid deliverAt timestamp' });
  }

  const finalTitle = title || '🐾 Recordatorio Snoopy';
  const finalBody = body || '';
  const nowMs = Date.now();
  // If due right now (within 15 seconds), deliver immediately
  if (deliverMs <= nowMs + 15000) {
    try {
      const webpush = configureWebPush();
      await webpush.sendNotification(
        subscription,
        JSON.stringify({ title: finalTitle, body: finalBody, url, tag })
      );
      return res.status(200).json({ ok: true, deliveredImmediately: true });
    } catch (err) {
      return res.status(500).json({ error: err?.message || 'Immediate push failed' });
    }
  }

  if (!env.scheduledReady) {
    return res.status(503).json({ error: 'QSTASH_NOT_CONFIGURED' });
  }

  try {
    const deliverUrl = `${getPublicOrigin(req)}/api/deliver-push`;
    const innerPayload = JSON.stringify({
      subscription,
      title: finalTitle,
      body: finalBody,
      url,
      tag,
    });
    const canonical = buildCanonicalSignString({
      endpoint: subscription.endpoint,
      title: finalTitle,
      body: finalBody,
      tag,
    });
    const sig = signDeliveryPayload(canonical, env.privateKey);
    const notBeforeSec = Math.floor(deliverMs / 1000);

    const publishEndpoint = `${env.qstashUrl}/v2/publish/${encodeURIComponent(deliverUrl)}`;
    const qRes = await fetch(publishEndpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.qstashToken}`,
        'Content-Type': 'application/json',
        'Upstash-Not-Before': String(notBeforeSec),
        'Upstash-Retries': '2',
        'Upstash-Forward-x-snoopy-sig': sig,
      },
      body: innerPayload,
    });

    const data = await qRes.json().catch(() => ({}));
    if (!qRes.ok) {
      return res.status(qRes.status).json({ error: data?.error || 'QStash scheduling failed' });
    }

    return res.status(200).json({
      ok: true,
      scheduled: true,
      messageId: data.messageId || null,
      deliverAt: deliverMs,
    });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Schedule failed' });
  }
}
