#!/usr/bin/env python3
"""Send a small host snapshot to Daily; no third-party Python packages required."""
import argparse
import datetime
import json
import os
from pathlib import Path
import sys
import time
import urllib.error
import urllib.request

ENDPOINT = 'https://thoots.me/api/daily/metrics'

def cpu_counters():
    fields = Path('/proc/stat').read_text().splitlines()[0].split()
    if fields[0] != 'cpu':
        raise ValueError('Missing CPU counters')
    values = [int(v) for v in fields[1:9]]  # Guest counters duplicate user/nice.
    return sum(values), values[3] + values[4]

def collect(disk_path):
    before, idle_before = cpu_counters()
    time.sleep(1)
    after, idle_after = cpu_counters()
    if after <= before:
        raise ValueError('CPU sample unavailable')
    cpu = max(0, min(100, 100 * (1 - (idle_after - idle_before) / (after - before))))
    memory = {}
    for line in Path('/proc/meminfo').read_text().splitlines():
        key, value = line.split(':', 1)
        if key in ('MemTotal', 'MemAvailable'):
            memory[key] = int(value.split()[0]) * 1024
    disk = os.statvfs(disk_path)
    return {'host': 'optiplex01', 'collectedAt': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'cpuPercent': round(cpu, 1),
            'memory': {'totalBytes': memory['MemTotal'], 'availableBytes': memory['MemAvailable']},
            'disk': {'totalBytes': disk.f_blocks * disk.f_frsize, 'availableBytes': disk.f_bavail * disk.f_frsize}}

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None  # Never forward the collector credential to a redirect target.

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--config', default=str(Path(__file__).with_name('config.json')))
    parser.add_argument('--dry-run', action='store_true', help='Print aggregate metrics without sending a request')
    args = parser.parse_args()
    config = json.loads(Path(args.config).read_text())
    if config.get('endpoint') != ENDPOINT:
        raise ValueError('Unexpected collector endpoint')
    snapshot = collect(config.get('diskPath', '/home/thoots/homelab'))
    if args.dry_run:
        print(json.dumps(snapshot, indent=2))
        return
    token = config['token']
    if len(token) < 43 or any(c not in 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-' for c in token):
        raise ValueError('Invalid collector credential')
    request = urllib.request.Request(ENDPOINT, data=json.dumps(snapshot).encode(), method='POST', headers={
        'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token, 'User-Agent': 'optiplex01-daily-metrics/1.0'})
    with urllib.request.build_opener(NoRedirect).open(request, timeout=15) as response:
        if response.status != 200:
            raise ValueError('Snapshot rejected')
    print('Snapshot sent successfully')

if __name__ == '__main__':
    try:
        main()
    except urllib.error.HTTPError as error:
        print(f'Snapshot failed: HTTP {error.code}', file=sys.stderr)
        sys.exit(1)
    except Exception as error:
        print(f'Snapshot failed ({type(error).__name__}); check configuration and connectivity.', file=sys.stderr)
        sys.exit(1)
