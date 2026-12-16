@echo off
title Mini Shop - Phase 10 fix + second load test
cd /d "%~dp0"
if "%~1"=="inner" goto inner
cmd /c ""%~f0" inner" 2>&1 | powershell -NoProfile -Command "$input | Tee-Object -FilePath 'step10b-log.txt'"
if exist step10b-failed.flag (
  del step10b-failed.flag
  echo.
  echo ===== A step failed. Paste step10b-log.txt here. =====
  pause >nul
  exit /b
)
echo.
echo ===== Part 1 done. Now the second load test starts in this window... =====
call "%~dp0run-step10.bat" after
exit /b

:inner
echo [1/4] Switching the password library from bcryptjs (plain JavaScript) to native bcrypt...
cd server
call npm uninstall bcryptjs
if errorlevel 1 goto fail
call npm install bcrypt@6
if errorlevel 1 goto fail
call npm install -D @types/bcrypt@6
if errorlevel 1 goto fail

echo [2/4] TypeScript check (no output below means OK)...
call npx tsc --noEmit
if errorlevel 1 goto fail
call npx tsc -p tsconfig.test.json
if errorlevel 1 goto fail

echo [3/4] Running all server tests again (docker database must be running)...
docker compose up -d
call npm test
if errorlevel 1 goto fail
cd ..

echo [4/4] Part 1 finished. The Docker image will be rebuilt with the new code in the next part.
goto :eof

:fail
echo ERROR: a step failed. Read the message above.
echo failed> step10b-failed.flag
goto :eof
