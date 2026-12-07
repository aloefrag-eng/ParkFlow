#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
[[ -f .env ]] || { echo 'Run bash setup.sh first.' >&2; exit 1; }
npm run db:generate
npm run db:migrate
npm start
