import crypto from 'node:crypto';

const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export function getRedisEnv() {
  const url = (
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.KV_REST_API_URL ||
    ''
  )
    .trim()
    .replace(/\/$/, '');
  const token = (
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    ''
  ).trim();

  const rawSecret =
    (process.env.AUTH_SECRET || '').trim() ||
    (token ? crypto.createHash('sha256').update(`snoopy-auth:${token}:${process.env.VAPID_PRIVATE_KEY || ''}`).digest('hex') : '');

  return {
    url,
    token,
    secret: rawSecret,
    cloudReady: Boolean(url && token && rawSecret),
  };
}

export async function redisCmd(commandArray) {
  const env = getRedisEnv();
  if (!env.cloudReady) {
    throw new Error('CLOUD_DB_NOT_CONFIGURED');
  }
  const res = await fetch(env.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(commandArray),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) {
    throw new Error(data.error || `Redis error (${res.status})`);
  }
  return data.result;
}

export function hashPasswordScrypt(password, salt) {
  const derived = crypto.scryptSync(String(password), String(salt), 64);
  return derived.toString('hex');
}

export function verifyPasswordScrypt(password, salt, expectedHex) {
  try {
    const candidateHex = hashPasswordScrypt(password, salt);
    return crypto.timingSafeEqual(Buffer.from(candidateHex, 'hex'), Buffer.from(expectedHex, 'hex'));
  } catch {
    return false;
  }
}

export function generateSaltHex() {
  return crypto.randomBytes(16).toString('hex');
}

function toBase64Url(input) {
  return Buffer.from(input).toString('base64url');
}

function fromBase64Url(str) {
  return Buffer.from(str, 'base64url').toString('utf8');
}

export function createSessionToken(sessionPayload) {
  const env = getRedisEnv();
  const body = {
    id: sessionPayload.id,
    email: sessionPayload.email,
    name: sessionPayload.name,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = toBase64Url(JSON.stringify(body));
  const sig = crypto.createHmac('sha256', env.secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const env = getRedisEnv();
  if (!env.secret) return null;

  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;

  const expectedSig = crypto.createHmac('sha256', env.secret).update(encoded).digest('base64url');
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(fromBase64Url(encoded));
    if (!parsed.id || !parsed.email || (parsed.exp && Date.now() > parsed.exp)) {
      return null;
    }
    return { id: parsed.id, email: parsed.email, name: parsed.name };
  } catch {
    return null;
  }
}

export function extractBearerToken(req) {
  const auth = req.headers.authorization || req.headers.Authorization || '';
  if (typeof auth === 'string' && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  return '';
}

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
