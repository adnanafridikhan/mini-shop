@echo off
title Mini Shop - Phase 6 orders
cd /d "%~dp0"
if "%~1"=="inner" goto inner
cmd /c ""%~f0" inner" 2>&1 | powershell -NoProfile -Command "$input | Tee-Object -FilePath 'step6-log.txt'"
echo.
echo ===== Finished. The result is saved in step6-log.txt. You can close this window. =====
pause >nul
exit /b

:inner
echo [1/7] Making sure the database container is running (Docker Desktop must be open)...
docker compose up -d
if errorlevel 1 goto fail
timeout /t 6 /nobreak >nul

echo [2/7] Stopping any old server on port 3000...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000 " ^| findstr LISTENING') do taskkill /F /PID %%a >nul 2>&1

echo [3/7] Creating the order tables in the database and updating the Prisma client...
cd server
call npx prisma migrate deploy
if errorlevel 1 goto fail
call npx prisma generate
if errorlevel 1 goto fail
echo --- TypeScript check (no output below means OK)
call npx tsc --noEmit
if errorlevel 1 goto fail
cd ..
rem Remove the empty "drift_check" migration the first run created (it was empty = database and schema match).
for /d %%d in (server\prisma\migrations\*_drift_check) do rmdir /s /q "%%d"

echo [4/7] Starting the server in a new window (keep that window open)...
start "Mini Shop API" cmd /k "cd /d %~dp0server && npm run dev"
timeout /t 12 /nobreak >nul

echo [5/7] Testing the orders API...
node step6-check.mjs
if errorlevel 1 goto fail

echo [6/7] Checking the website builds...
cd client
call npm run build
if errorlevel 1 goto fail
call npm run lint
if errorlevel 1 goto fail
cd ..

echo [7/7] Saving to Git (stops if a secret, .env, or an unexpected migration is staged)...
git add server client
git diff --cached --name-only | findstr /R /C:"\.env$" /C:"generated/" /C:"\.tmp$"
if not errorlevel 1 goto unsafe
git diff --cached --name-only | findstr /C:"prisma/migrations" | findstr /V /C:"add_orders"
if not errorlevel 1 goto unsafe
git commit -m "feat: add orders, checkout and order history"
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
