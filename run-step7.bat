@echo off
title Mini Shop - Phase 7 admin
cd /d "%~dp0"
if "%~1"=="inner" goto inner
cmd /c ""%~f0" inner" 2>&1 | powershell -NoProfile -Command "$input | Tee-Object -FilePath 'step7-log.txt'"
echo.
echo ===== Finished. The result is saved in step7-log.txt. You can close this window. =====
pause >nul
exit /b

:inner
echo [1/7] Making sure the database container is running (Docker Desktop must be open)...
docker compose up -d
if errorlevel 1 goto fail
timeout /t 6 /nobreak >nul

echo [2/7] Stopping any old server on port 3000...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000 " ^| findstr LISTENING') do taskkill /F /PID %%a >nul 2>&1

echo [3/7] TypeScript check of the server (no output below means OK)...
cd server
call npx tsc --noEmit
if errorlevel 1 goto fail

echo [4/7] Making your account an ADMIN...
call npm run admin:make -- adnanafridi16@gmail.com
if errorlevel 1 goto fail
cd ..

echo [5/7] Starting the server in a new window, then testing the admin API...
start "Mini Shop API" cmd /k "cd /d %~dp0server && npm run dev"
timeout /t 12 /nobreak >nul
node step7-check.mjs
if errorlevel 1 goto fail

echo [6/7] Checking the website builds...
cd client
call npm run build
if errorlevel 1 goto fail
call npm run lint
if errorlevel 1 goto fail
cd ..

echo [7/7] Saving to Git (stops if a secret, .env, or a migration is staged)...
git add server client
git diff --cached --name-only | findstr /R /C:"\.env$" /C:"generated/" /C:"\.tmp$" /C:"prisma/migrations"
if not errorlevel 1 goto unsafe
git commit -m "feat: add admin dashboard, order status management and make-admin script"
git push
echo RESULT: script finished
goto :eof

:unsafe
echo ERROR: a secret file or an unexpected migration is staged. Nothing was committed.
git reset
goto :eof

:fail
echo ERROR: a step failed. Read the message above.
goto :eof
