import {
  getRedisEnv,
  redisCmd,
  verifySessionToken,
  extractBearerToken,
} from './_cloudDb.js';

export default async function handler(req, res) {
  const env = getRedisEnv();
  if (!env.cloudReady) {
    return res.status(503).json({ ok: false, errorCode: 'CLOUD_NOT_CONFIGURED' });
  }

  const token = extractBearerToken(req);
  const user = verifySessionToken(token);
  if (!user) {
    return res.status(401).json({ ok: false, errorCode: 'UNAUTHORIZED' });
  }

  const agendaKey = `snoopy:agenda:${user.id}`;

  if (req.method === 'GET') {
    try {
      const raw = await redisCmd(['GET', agendaKey]);
      if (!raw) {
        return res.status(200).json({ ok: true, data: null });
      }
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      return res.status(200).json({ ok: true, data: parsed });
    } catch (err) {
      return res.status(500).json({ ok: false, error: err?.message || 'Read failed' });
    }
  }

  if (req.method === 'PUT' || req.method === 'POST') {
    try {
      const payload = req.body?.data;
      if (!payload || typeof payload !== 'object') {
        return res.status(400).json({ ok: false, error: 'Missing agenda data' });
      }
      const record = {
        ...payload,
        updatedAt: payload.updatedAt || Date.now(),
      };
      await redisCmd(['SET', agendaKey, JSON.stringify(record)]);
      return res.status(200).json({ ok: true, updatedAt: record.updatedAt });
    } catch (err) {
      return res.status(500).json({ ok: false, error: err?.message || 'Write failed' });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
