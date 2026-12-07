@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 22 LTS first & pause & exit /b 1)
if not exist .env (
 copy .env.example .env >nul
 node -e "const f=require('fs');f.writeFileSync('.env',f.readFileSync('.env','utf8').replace('replace-with-a-random-secret-at-least-32-characters',require('crypto').randomBytes(48).toString('hex')))"
)
call npm install || goto fail
call npm run db:generate || goto fail
node -e "require('dotenv').config();const u=new URL(process.env.DATABASE_URL);const s=require('net').connect({host:u.hostname,port:Number(u.port||5432)});s.setTimeout(5000);s.on('connect',()=>{s.end()});s.on('error',()=>process.exit(1));s.on('timeout',()=>{s.destroy();process.exit(1)})" || goto dbfail
call npm run db:migrate || goto fail
call npm run db:seed || goto fail
call npm start
pause
exit /b
:dbfail
echo PostgreSQL is not reachable. Start the PostgreSQL Windows service or configure DATABASE_URL in .env.
echo Docker is optional. See README.md.
pause
exit /b 1
:fail
echo Setup failed. Check the error above, PostgreSQL, .env and README.md.
pause
exit /b 1
