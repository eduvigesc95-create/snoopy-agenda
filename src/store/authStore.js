const ACCOUNTS_KEY = 'snoopy_agenda_accounts_v1';
const SESSION_KEY = 'snoopy_agenda_session_v1';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function bytesToHex(bytes) {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSalt() {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint8Array(16);
    crypto.getRandomValues(arr);
    return bytesToHex(arr);
  }
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

async function hashPasswordLocal(password, salt) {
  const input = `${salt}:${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return bytesToHex(new Uint8Array(digest));
  }
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}

function loadLocalAccounts() {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalAccounts(accounts) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

export function getActiveSession() {
  try {
    const rawLocal = localStorage.getItem(SESSION_KEY);
    if (rawLocal) return JSON.parse(rawLocal);
    const rawSession = sessionStorage.getItem(SESSION_KEY);
    if (rawSession) return JSON.parse(rawSession);
  } catch {
    // ignore corrupted session
  }
  return null;
}

export function persistSession(session, remember = true) {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
  const serialized = JSON.stringify(session);
  if (remember) {
    localStorage.setItem(SESSION_KEY, serialized);
  } else {
    sessionStorage.setItem(SESSION_KEY, serialized);
  }
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
}

export function hasAnyAccount() {
  return loadLocalAccounts().length > 0;
}

export function validateEmail(email) {
  return EMAIL_REGEX.test(String(email || '').trim().toLowerCase());
}

export async function fetchAuthCloudStatus() {
  try {
    const res = await fetch('/api/auth-status', { cache: 'no-store' });
    if (!res.ok) return { cloudReady: false };
    const data = await res.json().catch(() => ({}));
    return { cloudReady: Boolean(data.cloudReady) };
  } catch {
    return { cloudReady: false };
  }
}

export async function registerAccount({ name, email, password, confirmPassword, remember = true }) {
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const pass = String(password || '');
  const confirm = String(confirmPassword || '');

  if (!cleanName) return { ok: false, errorCode: 'NAME_REQUIRED' };
  if (!validateEmail(cleanEmail)) return { ok: false, errorCode: 'INVALID_EMAIL' };
  if (pass.length < 6) return { ok: false, errorCode: 'PASSWORD_TOO_SHORT' };
  if (pass !== confirm) return { ok: false, errorCode: 'PASSWORD_MISMATCH' };

  // 1. Try real cloud database registration on Vercel first (enforces global unique emails across all devices!)
  try {
    const res = await fetch('/api/auth-register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: cleanName,
        email: cleanEmail,
        password: pass,
        confirmPassword: confirm,
      }),
    });

    if (res.status !== 404 && res.status !== 503) {
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        return { ok: false, errorCode: data.errorCode || 'SERVER_ERROR' };
      }
      const session = {
        ...data.session,
        token: data.token,
        mode: 'cloud',
      };
      persistSession(session, remember);
      return { ok: true, session };
    }
  } catch {
    // Network/dev-server without /api -> fallback to local browser auth below
  }

  // 2. Local fallback (only when cloud DB isn't connected yet or running local Vite dev)
  const accounts = loadLocalAccounts();
  if (accounts.some((a) => a.email === cleanEmail)) {
    return { ok: false, errorCode: 'EMAIL_EXISTS' };
  }

  const salt = generateSalt();
  const passwordHash = await hashPasswordLocal(pass, salt);
  const id = `acc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

  const newAccount = {
    id,
    name: cleanName,
    email: cleanEmail,
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  saveLocalAccounts([...accounts, newAccount]);

  const session = { id: newAccount.id, name: newAccount.name, email: newAccount.email, mode: 'local' };
  persistSession(session, remember);
  return { ok: true, session };
}

export async function loginAccount({ email, password, remember = true }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const pass = String(password || '');

  if (!validateEmail(cleanEmail)) return { ok: false, errorCode: 'INVALID_EMAIL' };
  if (!pass) return { ok: false, errorCode: 'PASSWORD_REQUIRED' };

  // 1. Try real cloud database login on Vercel first
  try {
    const res = await fetch('/api/auth-login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail, password: pass }),
    });

    if (res.status !== 404 && res.status !== 503) {
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        return { ok: false, errorCode: data.errorCode || 'INVALID_CREDENTIALS' };
      }
      const session = {
        ...data.session,
        token: data.token,
        mode: 'cloud',
      };
      persistSession(session, remember);
      return { ok: true, session };
    }
  } catch {
    // Fallback to local auth when running offline or without cloud DB
  }

  // 2. Local fallback
  const accounts = loadLocalAccounts();
  const account = accounts.find((a) => a.email === cleanEmail);
  if (!account) {
    return { ok: false, errorCode: 'INVALID_CREDENTIALS' };
  }

  const candidateHash = await hashPasswordLocal(pass, account.salt);
  if (candidateHash !== account.passwordHash) {
    return { ok: false, errorCode: 'INVALID_CREDENTIALS' };
  }

  const session = { id: account.id, name: account.name, email: account.email, mode: 'local' };
  persistSession(session, remember);
  return { ok: true, session };
}
