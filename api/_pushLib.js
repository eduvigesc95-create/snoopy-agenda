import crypto from 'node:crypto';
import * as webpushModule from 'web-push';

const webpush = webpushModule.default || webpushModule;

export function getPushEnv() {
  const publicKey = (process.env.VAPID_PUBLIC_KEY || '').trim();
  const privateKey = (process.env.VAPID_PRIVATE_KEY || '').trim();
  const subject = (process.env.VAPID_SUBJECT || 'mailto:snoopy-agenda@example.com').trim();
  const qstashToken = (process.env.QSTASH_TOKEN || '').trim();
  const qstashUrl = (process.env.QSTASH_URL || 'https://qstash.upstash.io').replace(/\/$/, '');

  return {
    publicKey,
    privateKey,
    subject,
    qstashToken,
    qstashUrl,
    vapidReady: Boolean(publicKey && privateKey),
    scheduledReady: Boolean(publicKey && privateKey && qstashToken),
  };
}

export function configureWebPush() {
  const env = getPushEnv();
  if (!env.vapidReady) {
    throw new Error('VAPID_NOT_CONFIGURED');
  }
  webpush.setVapidDetails(env.subject, env.publicKey, env.privateKey);
  return webpush;
}

export function buildCanonicalSignString({ endpoint, title, body, tag }) {
  return `${endpoint || ''}|${title || ''}|${body || ''}|${tag || ''}`;
}

export function signDeliveryPayload(dataString, secret) {
  return crypto.createHmac('sha256', secret).update(dataString).digest('hex');
}

export function verifyDeliverySignature(dataString, signature, secret) {
  if (!signature || !secret) return false;
  const expected = signDeliveryPayload(dataString, secret);
  try {
    return crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(signature, 'hex'));
  } catch {
    return false;
  }
}

export function getPublicOrigin(req) {
  const proto = req.headers['x-forwarded-proto'] || 'https';
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  return `${proto}://${host}`;
}
