import { json } from '../../../lib/daily/shared.js';
import { METRICS_KEY, validateSnapshot, tokenMatches, boundedJson } from '../../../lib/daily/metrics.js';

export async function onRequest(context) {
  if (context.request.method !== 'POST') return json({ error: 'Use POST' }, 405);
  const expected = context.env.HOMELAB_INGEST_TOKEN?.trim();
  if (!expected || !context.env.HOMELAB_METRICS) return json({ error: 'Collector not configured' }, 503);
  const supplied = context.request.headers.get('Authorization')?.match(/^Bearer ([A-Za-z0-9_-]{43,128})$/)?.[1];
  if (!await tokenMatches(supplied, expected)) return json({ error: 'Not authorized' }, 401);
  if (!context.request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return json({ error: 'Use application/json' }, 415);
  let snapshot;
  try { snapshot = validateSnapshot(await boundedJson(context.request)); }
  catch { return json({ error: 'Invalid snapshot' }, 400); }
  try {
    await context.env.HOMELAB_METRICS.put(METRICS_KEY, JSON.stringify({ ...snapshot, receivedAt: new Date().toISOString() }));
    return json({ accepted: true });
  } catch { return json({ error: 'Snapshot could not be saved' }, 503); }
}
