@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist .env (echo Run setup.bat first. & pause & exit /b 1)
if not exist node_modules (echo Run update.bat first. & pause & exit /b 1)
call npm run db:generate || goto fail
call npm run db:migrate || goto fail
call npm start
pause
exit /b
:fail
echo Startup failed. Check PostgreSQL and the error above.
pause
exit /b 1
