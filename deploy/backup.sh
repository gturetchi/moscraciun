#!/bin/sh
# Daily database backup, run by cron. Keeps 14 days. The files contain names and contacts.
set -eu
umask 077
cd "$(dirname "$0")"
mkdir -p backups
file=backups/$(date +%F).dump
docker exec moscraciun-db-1 pg_dump --username moscraciun --format custom moscraciun >"$file.part"
mv "$file.part" "$file"
find backups -name '*.dump' -mtime +14 -delete
