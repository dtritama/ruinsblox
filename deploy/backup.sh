#!/usr/bin/env bash
# Nightly backup on the VPS (cron, see docs/deploy.md): database + uploaded images, kept 14 days.
set -euo pipefail
umask 077
cd /opt/ruinsblox/app
compose() { docker compose --env-file /opt/ruinsblox/.env -f deploy/compose.yml "$@"; }
out=/opt/ruinsblox/backups
stamp=$(date +%Y%m%d-%H%M%S)
mkdir -p "$out"

compose exec -T postgres pg_dump -U ruinsblox -Fc ruinsblox > "$out/db-$stamp.dump.part"
# Fails when the dump can't be read back.
compose exec -T postgres pg_restore --list < "$out/db-$stamp.dump.part" >/dev/null
mv "$out/db-$stamp.dump.part" "$out/db-$stamp.dump"

docker run --rm -v ruinsblox_uploads:/u:ro postgres:17-alpine tar -C /u -czf - . > "$out/uploads-$stamp.tar.gz.part"
mv "$out/uploads-$stamp.tar.gz.part" "$out/uploads-$stamp.tar.gz"

find "$out" -type f -mtime +14 -delete
echo "backup ok: $stamp"
