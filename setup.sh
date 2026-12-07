#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
command -v node >/dev/null && command -v npm >/dev/null || { echo 'Install Node.js and npm first.' >&2; exit 1; }
if [[ ! -f .env ]]; then
  umask 077
  node --input-type=module - <<'JS'
import {readFileSync,writeFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
let env=readFileSync('.env.example','utf8').replace(/^JWT_SECRET=.*$/m, 'JWT_SECRET="'+randomBytes(48).toString('hex')+'"').replace(/^ADMIN_PASSWORD=.*$/m,'ADMIN_PASSWORD=Pf-'+randomBytes(16).toString('hex')+'!');
writeFileSync('.env',env,{mode:0o600,flag:'wx'});
JS
  echo 'Created .env with a random admin password. Read ADMIN_PASSWORD locally before login.'
fi
npm install --include=dev
npm run db:generate
npm run db:migrate
npm run db:seed
npm test
npm start
