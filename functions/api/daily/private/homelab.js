import { owner } from '../../../../lib/daily/auth.js';
import { json } from '../../../../lib/daily/shared.js';
import { METRICS_KEY, STALE_AFTER_MS, shortcuts } from '../../../../lib/daily/metrics.js';

export async function onRequestGet(context) {
  const auth = await owner(context);
  if (auth.error) return auth.error;
  const links = shortcuts(context.env);
  if (!context.env.HOMELAB_METRICS) return json({ host: METRICS_KEY, snapshot: null, status: 'unconfigured', links });
  try {
    const snapshot = await context.env.HOMELAB_METRICS.get(METRICS_KEY, 'json');
    if (!snapshot) return json({ host: METRICS_KEY, snapshot: null, status: 'waiting', links });
    const stale = Date.now() - Date.parse(snapshot.collectedAt) > STALE_AFTER_MS;
    return json({ host: METRICS_KEY, snapshot, status: stale ? 'stale' : 'fresh', links });
  } catch { return json({ host: METRICS_KEY, snapshot: null, status: 'unavailable', links }); }
}
