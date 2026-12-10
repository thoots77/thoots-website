#!/usr/bin/env python3
"""Prepare an unprivileged collector and its systemd timer; do not start it yet."""
import getpass
import json
import os
from pathlib import Path
import secrets
import subprocess
import tempfile

base = Path(__file__).resolve().parent
if os.getuid() == 0:
    raise SystemExit('Run as your normal thoots account, without sudo. The installer asks sudo only to install systemd units.')
os.chmod(base, 0o700)
config_path = base / 'config.json'
if config_path.exists():
    config = json.loads(config_path.read_text())
else:
    config = {'endpoint': 'https://thoots.me/api/daily/metrics', 'diskPath': str(Path.home() / 'homelab'), 'token': secrets.token_urlsafe(48)}
    with config_path.open('x') as output:
        os.chmod(config_path, 0o600)
        json.dump(config, output, indent=2)
os.chmod(config_path, 0o600)
user = getpass.getuser()
service = f'''[Unit]
Description=Send aggregate homelab metrics to Daily
After=network-online.target
Wants=network-online.target

[Service]
Type=oneshot
User={user}
ExecStart=/usr/bin/python3 {json.dumps(str(base / 'collector.py'))}
TimeoutStartSec=30
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=read-only
PrivateTmp=true
RestrictAddressFamilies=AF_UNIX AF_INET AF_INET6
Environment=PYTHONDONTWRITEBYTECODE=1
'''
timer = '''[Unit]
Description=Refresh Daily homelab metrics every five minutes

[Timer]
OnBootSec=1min
OnUnitActiveSec=5min
RandomizedDelaySec=10s
Unit=daily-metrics.service

[Install]
WantedBy=timers.target
'''
with tempfile.TemporaryDirectory() as directory:
    for name, content in [('daily-metrics.service', service), ('daily-metrics.timer', timer)]:
        source = Path(directory) / name
        source.write_text(content)
        subprocess.run(['sudo', 'install', '-m', '644', str(source), '/etc/systemd/system/' + name], check=True)
subprocess.run(['sudo', 'systemctl', 'daemon-reload'], check=True)
print('\nCollector prepared. Copy this value into Cloudflare production Secret HOMELAB_INGEST_TOKEN. Do not paste it in chat:\n')
print(config['token'])
print('\nAfter saving it in Cloudflare and redeploying, run:\n  sudo systemctl enable --now daily-metrics.timer\n  sudo systemctl start daily-metrics.service\n  sudo journalctl -u daily-metrics.service -n 5 --no-pager')
