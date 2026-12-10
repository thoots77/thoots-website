export const METRICS_KEY = 'optiplex01';
export const STALE_AFTER_MS = 15 * 60 * 1000;

export function validateSnapshot(value, now = Date.now()) {
  if (!value || value.host !== METRICS_KEY) throw Error('Invalid host');
  const time = Date.parse(value.collectedAt);
  if (!Number.isFinite(time) || time > now + 60000 || time < now - STALE_AFTER_MS) throw Error('Invalid timestamp');
  if (!Number.isFinite(value.cpuPercent) || value.cpuPercent < 0 || value.cpuPercent > 100) throw Error('Invalid CPU');
  const resource = (data) => {
    if (!data || !Number.isSafeInteger(data.totalBytes) || data.totalBytes <= 0 || data.totalBytes > 1e15 || !Number.isSafeInteger(data.availableBytes) || data.availableBytes < 0 || data.availableBytes > data.totalBytes) throw Error('Invalid resource');
    return { totalBytes: data.totalBytes, availableBytes: data.availableBytes };
  };
  return { host: METRICS_KEY, collectedAt: new Date(time).toISOString(), cpuPercent: Math.round(value.cpuPercent * 10) / 10, memory: resource(value.memory), disk: resource(value.disk) };
}

export function shortcuts(env) {
  const result = [];
  for (const [name, key, icon] of [['Nginx Proxy Manager', 'HOMELAB_NPM_URL', 'server'], ['Portainer', 'HOMELAB_PORTAINER_URL', 'containers']]) {
    try {
      const url = new URL(env[key]);
      if (url.protocol === 'https:' && !url.username && !url.password) result.push({ name, url: url.href, icon, tailnet: true });
    } catch { /* Unconfigured links stay absent. */ }
  }
  result.push({ name: 'Tailscale', url: 'https://login.tailscale.com/admin/machines', icon: 'network', tailnet: false });
  return result;
}

export async function tokenMatches(actual, expected) {
  if (!actual || actual.length > 128 || !expected || expected.length < 43 || expected.length > 128) return false;
  const encode = new TextEncoder();
  const [a, b] = await Promise.all([actual, expected].map(value => crypto.subtle.digest('SHA-256', encode.encode(value))));
  const aa = new Uint8Array(a), bb = new Uint8Array(b);
  let mismatch = 0;
  for (let i = 0; i < aa.length; i++) mismatch |= aa[i] ^ bb[i];
  return mismatch === 0;
}

export async function boundedJson(request, limit = 4096) {
  if (Number(request.headers.get('content-length')) > limit) throw Error('Oversized body');
  const reader = request.body?.getReader();
  if (!reader) throw Error('Missing body');
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) { await reader.cancel(); throw Error('Oversized body'); }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  return JSON.parse(new TextDecoder().decode(bytes));
}
