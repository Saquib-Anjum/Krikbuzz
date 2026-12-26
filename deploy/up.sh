#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
umask 077
export KRIKBUZZ_ENV_FILE=.env.production
if [ ! -e "$KRIKBUZZ_ENV_FILE" ]; then
  cp .env.example "$KRIKBUZZ_ENV_FILE"
  echo "Created private .env.production with external integrations disabled."
fi
docker compose config --quiet
docker compose build app1
docker compose up -d --no-build --wait --wait-timeout 120
for port in 3201 3202; do
  curl --max-time 10 -fsS "http://127.0.0.1:$port/api/health"
  echo
done
