import { getRedisEnv } from './_cloudDb.js';

export default function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  const env = getRedisEnv();
  return res.status(200).json({
    cloudReady: env.cloudReady,
  });
}
