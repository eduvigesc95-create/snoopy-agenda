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

async function hashPassword(password, salt) {
  const input = `${salt}:${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return bytesToHex(new Uint8Array(digest));
  }
  // Fallback deterministic hash for non-HTTPS local contexts without crypto.subtle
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

function loadAccounts() {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveAccounts(accounts) {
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
  return loadAccounts().length > 0;
}

export function validateEmail(email) {
  return EMAIL_REGEX.test(String(email || '').trim().toLowerCase());
}

export async function registerAccount({ name, email, password, confirmPassword, remember = true }) {
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const pass = String(password || '');
  const confirm = String(confirmPassword || '');

  if (!cleanName) {
    return { ok: false, errorCode: 'NAME_REQUIRED' };
  }
  if (!validateEmail(cleanEmail)) {
    return { ok: false, errorCode: 'INVALID_EMAIL' };
  }
  if (pass.length < 6) {
    return { ok: false, errorCode: 'PASSWORD_TOO_SHORT' };
  }
  if (pass !== confirm) {
    return { ok: false, errorCode: 'PASSWORD_MISMATCH' };
  }

  const accounts = loadAccounts();
  if (accounts.some((a) => a.email === cleanEmail)) {
    return { ok: false, errorCode: 'EMAIL_EXISTS' };
  }

  const salt = generateSalt();
  const passwordHash = await hashPassword(pass, salt);
  const id = `acc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

  const newAccount = {
    id,
    name: cleanName,
    email: cleanEmail,
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  saveAccounts([...accounts, newAccount]);

  const session = { id: newAccount.id, name: newAccount.name, email: newAccount.email };
  persistSession(session, remember);

  return { ok: true, session };
}

export async function loginAccount({ email, password, remember = true }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const pass = String(password || '');

  if (!validateEmail(cleanEmail)) {
    return { ok: false, errorCode: 'INVALID_EMAIL' };
  }
  if (!pass) {
    return { ok: false, errorCode: 'PASSWORD_REQUIRED' };
  }

  const accounts = loadAccounts();
  const account = accounts.find((a) => a.email === cleanEmail);
  if (!account) {
    return { ok: false, errorCode: 'INVALID_CREDENTIALS' };
  }

  const candidateHash = await hashPassword(pass, account.salt);
  if (candidateHash !== account.passwordHash) {
    return { ok: false, errorCode: 'INVALID_CREDENTIALS' };
  }

  const session = { id: account.id, name: account.name, email: account.email };
  persistSession(session, remember);
  return { ok: true, session };
}
