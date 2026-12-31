import { getPushEnv } from './_pushLib.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const env = getPushEnv();
  if (!env.scheduledReady) {
    return res.status(200).json({ ok: true, skipped: true });
  }

  const { messageId } = req.body || {};
  if (!messageId) {
    return res.status(400).json({ error: 'Missing messageId' });
  }

  try {
    const delUrl = `${env.qstashUrl}/v2/messages/${encodeURIComponent(messageId)}`;
    await fetch(delUrl, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${env.qstashToken}`,
      },
    });
    return res.status(200).json({ ok: true });
  } catch {
    return res.status(200).json({ ok: false });
  }
}
