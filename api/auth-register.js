import crypto from 'node:crypto';
import {
  getRedisEnv,
  redisCmd,
  hashPasswordScrypt,
  generateSaltHex,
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

  const { name, email, password, confirmPassword } = req.body || {};
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const pass = String(password || '');
  const confirm = String(confirmPassword ?? pass);

  if (!cleanName) {
    return res.status(400).json({ ok: false, errorCode: 'NAME_REQUIRED' });
  }
  if (!EMAIL_REGEX.test(cleanEmail)) {
    return res.status(400).json({ ok: false, errorCode: 'INVALID_EMAIL' });
  }
  if (pass.length < 6) {
    return res.status(400).json({ ok: false, errorCode: 'PASSWORD_TOO_SHORT' });
  }
  if (pass !== confirm) {
    return res.status(400).json({ ok: false, errorCode: 'PASSWORD_MISMATCH' });
  }

  try {
    const salt = generateSaltHex();
    const passwordHash = hashPasswordScrypt(pass, salt);
    const id = `usr_${crypto.randomBytes(8).toString('hex')}`;

    const accountRecord = {
      id,
      name: cleanName,
      email: cleanEmail,
      salt,
      passwordHash,
      createdAt: new Date().toISOString(),
    };

    // Atomic NX write guarantees the same email can NEVER be registered twice across any device!
    const userKey = `snoopy:user:${cleanEmail}`;
    const setResult = await redisCmd(['SET', userKey, JSON.stringify(accountRecord), 'NX']);
    if (setResult !== 'OK') {
      return res.status(409).json({ ok: false, errorCode: 'EMAIL_EXISTS' });
    }

    const session = { id, name: cleanName, email: cleanEmail };
    const token = createSessionToken(session);

    return res.status(201).json({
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
