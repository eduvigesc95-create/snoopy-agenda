import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  signOut,
  onAuthStateChanged,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../firebase';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateEmail(email) {
  return EMAIL_REGEX.test(String(email || '').trim().toLowerCase());
}

export function isCloudAuthEnabled() {
  return Boolean(isFirebaseConfigured);
}

export async function fetchAuthCloudStatus() {
  return { cloudReady: Boolean(isFirebaseConfigured) };
}

export function hasAnyAccount() {
  return Boolean(isFirebaseConfigured);
}

function mapFirebaseUserToSession(user) {
  if (!user) return null;
  const fallbackName = user.email ? user.email.split('@')[0] : 'Snoopy Lover';
  return {
    id: user.uid,
    email: user.email || '',
    name: (user.displayName || fallbackName).slice(0, 60),
    mode: 'firebase',
  };
}

export function getActiveSession() {
  return mapFirebaseUserToSession(auth.currentUser);
}

export function subscribeAuthSession(onChange) {
  return onAuthStateChanged(auth, (user) => {
    onChange(mapFirebaseUserToSession(user));
  });
}

export async function clearSession() {
  await signOut(auth);
}

function mapAuthErrorCode(err) {
  const code = err?.code || '';
  if (code === 'auth/email-already-in-use') return 'EMAIL_EXISTS';
  if (code === 'auth/invalid-email') return 'INVALID_EMAIL';
  if (code === 'auth/weak-password') return 'PASSWORD_TOO_SHORT';
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found' ||
    code === 'auth/invalid-login-credentials'
  ) {
    return 'INVALID_CREDENTIALS';
  }
  if (code === 'auth/too-many-requests') return 'TOO_MANY_REQUESTS';
  return 'SERVER_ERROR';
}

export async function registerAccount({ name, email, password, confirmPassword, remember = true }) {
  const cleanName = String(name || '').trim().slice(0, 60);
  const cleanEmail = String(email || '').trim().toLowerCase();
  const pass = String(password || '');
  const confirm = String(confirmPassword || '');

  if (!cleanName) return { ok: false, errorCode: 'NAME_REQUIRED' };
  if (!validateEmail(cleanEmail)) return { ok: false, errorCode: 'INVALID_EMAIL' };
  if (pass.length < 6) return { ok: false, errorCode: 'PASSWORD_TOO_SHORT' };
  if (pass !== confirm) return { ok: false, errorCode: 'PASSWORD_MISMATCH' };

  try {
    await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
    const cred = await createUserWithEmailAndPassword(auth, cleanEmail, pass);
    await updateProfile(cred.user, { displayName: cleanName });
    const session = {
      id: cred.user.uid,
      email: cred.user.email || cleanEmail,
      name: cleanName,
      mode: 'firebase',
    };
    return { ok: true, session };
  } catch (err) {
    return { ok: false, errorCode: mapAuthErrorCode(err) };
  }
}

export async function loginAccount({ email, password, remember = true }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const pass = String(password || '');

  if (!validateEmail(cleanEmail)) return { ok: false, errorCode: 'INVALID_EMAIL' };
  if (!pass) return { ok: false, errorCode: 'PASSWORD_REQUIRED' };

  try {
    await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
    const cred = await signInWithEmailAndPassword(auth, cleanEmail, pass);
    const session = mapFirebaseUserToSession(cred.user);
    return { ok: true, session };
  } catch (err) {
    return { ok: false, errorCode: mapAuthErrorCode(err) };
  }
}
