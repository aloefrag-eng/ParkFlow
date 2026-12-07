@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist .env (echo .env not found. Run setup.bat first. & pause & exit /b 1)
call npm install || goto fail
call npm run db:generate || goto fail
call npm run db:migrate || goto fail
echo Update complete. Existing database records preserved.
call npm start
pause
exit /b
:fail
echo Update failed. Check PostgreSQL and the error above. Do not reset the database.
pause
exit /b 1
