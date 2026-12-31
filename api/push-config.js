import { getPushEnv } from './_pushLib.js';

export default function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const env = getPushEnv();
  return res.status(200).json({
    vapidReady: env.vapidReady,
    scheduledReady: env.scheduledReady,
    vapidPublicKey: env.vapidReady ? env.publicKey : null,
  });
}
