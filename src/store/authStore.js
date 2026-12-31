import { supabase, isSupabaseConfigured, setRememberSession, logSupabaseError } from '../supabase';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

let cachedSession = null;

export function validateEmail(email) {
  return EMAIL_REGEX.test(String(email || '').trim().toLowerCase());
}

export function isCloudAuthEnabled() {
  return Boolean(isSupabaseConfigured);
}

export async function fetchAuthCloudStatus() {
  return { cloudReady: Boolean(isSupabaseConfigured) };
}

export function hasAnyAccount() {
  return Boolean(isSupabaseConfigured);
}

function mapSupabaseUserToSession(user) {
  if (!user) return null;
  const fallbackName = user.email ? user.email.split('@')[0] : 'Snoopy Lover';
  const rawName =
    user.user_metadata?.display_name ||
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    fallbackName;
  return {
    id: user.id,
    email: user.email || '',
    name: String(rawName || fallbackName).trim().slice(0, 60) || fallbackName,
    mode: 'supabase',
  };
}

export function getActiveSession() {
  return cachedSession;
}

export function subscribeAuthSession(onChange) {
  let active = true;

  supabase.auth
    .getSession()
    .then(({ data, error }) => {
      if (!active) return;
      if (error) {
        logSupabaseError(error, 'auth.getSession');
      }
      const mapped = mapSupabaseUserToSession(data?.session?.user || null);
      cachedSession = mapped;
      onChange(mapped);
    })
    .catch((err) => {
      if (!active) return;
      logSupabaseError(err, 'auth.getSession.catch');
      cachedSession = null;
      onChange(null);
    });

  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((_event, nextSession) => {
    if (!active) return;
    const mapped = mapSupabaseUserToSession(nextSession?.user || null);
    cachedSession = mapped;
    onChange(mapped);
  });

  return () => {
    active = false;
    subscription?.unsubscribe();
  };
}

export async function clearSession() {
  cachedSession = null;
  const { error } = await supabase.auth.signOut();
  if (error) {
    logSupabaseError(error, 'auth.signOut');
  }
}

function mapAuthErrorCode(err) {
  const code = String(err?.code || '').toLowerCase();
  const msg = String(err?.message || '').toLowerCase();
  const status = Number(err?.status || 0);

  if (
    code === 'user_already_exists' ||
    code === 'email_exists' ||
    msg.includes('already registered') ||
    msg.includes('already exists')
  ) {
    return 'EMAIL_EXISTS';
  }
  if (code === 'email_not_confirmed' || msg.includes('email not confirmed')) {
    return 'EMAIL_NOT_CONFIRMED';
  }
  if (
    code === 'email_address_invalid' ||
    code === 'invalid_email' ||
    msg.includes('unable to validate email') ||
    msg.includes('invalid email')
  ) {
    return 'INVALID_EMAIL';
  }
  if (code === 'weak_password' || msg.includes('password should be at least')) {
    return 'PASSWORD_TOO_SHORT';
  }
  if (
    code === 'invalid_credentials' ||
    msg.includes('invalid login credentials') ||
    msg.includes('invalid credentials')
  ) {
    return 'INVALID_CREDENTIALS';
  }
  if (
    status === 429 ||
    code === 'over_request_rate_limit' ||
    code === 'over_email_send_rate_limit' ||
    msg.includes('rate limit') ||
    msg.includes('too many requests')
  ) {
    return 'TOO_MANY_REQUESTS';
  }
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
    setRememberSession(remember);
    const redirectTo = typeof window !== 'undefined' ? window.location.origin : undefined;
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password: pass,
      options: {
        data: { display_name: cleanName },
        emailRedirectTo: redirectTo,
      },
    });

    if (error) {
      return { ok: false, errorCode: mapAuthErrorCode(error) };
    }

    // When email confirmation is enabled, Supabase returns a user with an empty
    // identities array instead of an error if the email is already registered.
    if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return { ok: false, errorCode: 'EMAIL_EXISTS' };
    }

    if (!data?.session) {
      return {
        ok: true,
        needsEmailConfirmation: true,
        email: cleanEmail,
      };
    }

    const session = mapSupabaseUserToSession(data.session.user);
    cachedSession = session;
    return { ok: true, session };
  } catch (err) {
    logSupabaseError(err, 'auth.registerAccount');
    return { ok: false, errorCode: mapAuthErrorCode(err) };
  }
}

export async function loginAccount({ email, password, remember = true }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const pass = String(password || '');

  if (!validateEmail(cleanEmail)) return { ok: false, errorCode: 'INVALID_EMAIL' };
  if (!pass) return { ok: false, errorCode: 'PASSWORD_REQUIRED' };

  try {
    setRememberSession(remember);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password: pass,
    });

    if (error) {
      return { ok: false, errorCode: mapAuthErrorCode(error) };
    }

    const session = mapSupabaseUserToSession(data?.user || data?.session?.user || null);
    cachedSession = session;
    return { ok: true, session };
  } catch (err) {
    logSupabaseError(err, 'auth.loginAccount');
    return { ok: false, errorCode: mapAuthErrorCode(err) };
  }
}

export async function resendConfirmationEmail(email) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!validateEmail(cleanEmail)) return { ok: false, errorCode: 'INVALID_EMAIL' };

  try {
    const redirectTo = typeof window !== 'undefined' ? window.location.origin : undefined;
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: cleanEmail,
      options: { emailRedirectTo: redirectTo },
    });
    if (error) {
      return { ok: false, errorCode: mapAuthErrorCode(error) };
    }
    return { ok: true };
  } catch (err) {
    logSupabaseError(err, 'auth.resendConfirmationEmail');
    return { ok: false, errorCode: mapAuthErrorCode(err) };
  }
}
