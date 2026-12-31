import {
  getRedisEnv,
  redisCmd,
  verifyPasswordScrypt,
  createSessionToken,
  EMAIL_REGEX,
} from './_cloudDb.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const env = getRedisEnv();
  if (!env.cloudReady) {
    return res.status(503).json({ ok: false, errorCode: 'CLOUD_NOT_CONFIGURED' });
  }

  const { email, password } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  const pass = String(password || '');

  if (!EMAIL_REGEX.test(cleanEmail)) {
    return res.status(400).json({ ok: false, errorCode: 'INVALID_EMAIL' });
  }
  if (!pass) {
    return res.status(400).json({ ok: false, errorCode: 'PASSWORD_REQUIRED' });
  }

  try {
    const userKey = `snoopy:user:${cleanEmail}`;
    const raw = await redisCmd(['GET', userKey]);
    if (!raw) {
      return res.status(401).json({ ok: false, errorCode: 'INVALID_CREDENTIALS' });
    }

    const account = typeof raw === 'string' ? JSON.parse(raw) : raw;
    const valid = verifyPasswordScrypt(pass, account.salt, account.passwordHash);
    if (!valid) {
      return res.status(401).json({ ok: false, errorCode: 'INVALID_CREDENTIALS' });
    }

    const session = { id: account.id, name: account.name, email: account.email };
    const token = createSessionToken(session);

    return res.status(200).json({
      ok: true,
      session,
      token,
      mode: 'cloud',
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      errorCode: 'SERVER_ERROR',
      detail: err?.message,
    });
  }
}
