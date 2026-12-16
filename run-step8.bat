@echo off
title Mini Shop - Phase 8 testing
cd /d "%~dp0"
if "%~1"=="inner" goto inner
cmd /c ""%~f0" inner" 2>&1 | powershell -NoProfile -Command "$input | Tee-Object -FilePath 'step8-log.txt'"
echo.
echo ===== Finished. The result is saved in step8-log.txt. You can close this window. =====
pause >nul
exit /b

:inner
echo [1/7] Making sure the database container is running (Docker Desktop must be open)...
docker compose up -d
if errorlevel 1 goto fail
timeout /t 6 /nobreak >nul

echo [2/7] Installing the test tools (dev only, not used by the real shop)...
cd server
call npm install -D vitest@5 supertest@7 @types/supertest@7
if errorlevel 1 goto fail
cd ..\client
call npm install -D vitest@5
if errorlevel 1 goto fail
cd ..

echo [3/7] Server: TypeScript check of the app and the tests (no output below means OK)...
cd server
call npx tsc --noEmit
if errorlevel 1 goto fail
call npx tsc -p tsconfig.test.json
if errorlevel 1 goto fail

echo [4/7] Server: running all tests on the separate test database "minishop_test"...
call npm test
if errorlevel 1 goto fail
cd ..

echo [5/7] Website: running the tests...
cd client
call npm test
if errorlevel 1 goto fail

echo [6/7] Website: build and lint still work...
call npm run build
if errorlevel 1 goto fail
call npm run lint
if errorlevel 1 goto fail
cd ..

echo [7/7] Saving to Git (stops if a secret, .env, or a migration is staged)...
git add server client
git diff --cached --name-only | findstr /R /C:"\.env$" /C:"generated/" /C:"\.tmp$" /C:"prisma/migrations"
if not errorlevel 1 goto unsafe
git commit -m "test: add automated tests for server (Vitest + Supertest) and client"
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
