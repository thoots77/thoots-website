# Private Homelab widget

The Daily page retrieves aggregate host metrics and shortcuts through `/api/daily/private/homelab`, protected by the existing Google owner sign-in and server-side JWT validation. NPM and Portainer still require Tailscale when away from home.

## Cloudflare production settings

- KV binding `HOMELAB_METRICS`: namespace `daily-homelab-metrics`.
- Secret `HOMELAB_INGEST_TOKEN`: generated on the server by the installer; never commit or paste it into chat.
- Text variables `HOMELAB_NPM_URL` and `HOMELAB_PORTAINER_URL`: HTTPS console addresses.
- Existing Google Access and owner variables remain required.

Redeploy after changing settings. Do not add production credentials or storage to previews.

## Server installation

Download `homelab/daily-metrics/collector.py` and `setup.py` from a reviewed commit into `~/homelab/daily-metrics`. Run `python3 setup.py` as the normal server user. It creates a private local configuration, generates the upload token, and installs a systemd service and timer. It does not start collection yet.

Copy the generated token directly into the Cloudflare production secret, save, and redeploy. Then run:

```sh
sudo systemctl enable --now daily-metrics.timer
sudo systemctl start daily-metrics.service
sudo journalctl -u daily-metrics.service -n 5 --no-pager
```

The service runs as the normal user. It reads Linux aggregate counters and filesystem capacity, with no Docker socket or incoming server port. It sends HTTPS POST requests to `/api/daily/metrics` using the upload token. Redirects are refused.

## Readings and retention

- CPU: usage over a one-second sample.
- RAM: total minus Linux MemAvailable.
- Disk: capacity and space available to the normal user on the filesystem containing `~/homelab`.
- Collection runs approximately every five minutes. Only the latest snapshot is stored; no history or process details are collected.
- Readings older than fifteen minutes are marked delayed. A snapshot is not an independent uptime alert.

A five-minute schedule writes approximately 288 snapshots per day. Check Cloudflare's current free quotas before increasing frequency or adding hosts.

## Troubleshooting and removal

Check the service journal and `systemctl list-timers daily-metrics.timer`. HTTP 401 indicates an upload-token mismatch; 503 indicates missing configuration or unavailable storage. After changing Cloudflare settings, redeploy. Keep the host clock synchronized.

To rotate the upload token, stop the timer, replace the token in the mode-600 local `config.json` and Cloudflare secret, redeploy, and restart the timer. Never publish that configuration.

To stop collection:

```sh
sudo systemctl disable --now daily-metrics.timer
```

To remove it, also remove its two unit files from `/etc/systemd/system/`, run `sudo systemctl daemon-reload`, and remove the collector directory when no longer needed. The website can retain private shortcuts without incoming snapshots.
