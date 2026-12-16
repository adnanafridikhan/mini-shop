@echo off
title Mini Shop - Phase 10 load test
cd /d "%~dp0"
set LABEL=%~1
if "%LABEL%"=="" set LABEL=before
if "%~2"=="inner" goto inner
cmd /c ""%~f0" %LABEL% inner" 2>&1 | powershell -NoProfile -Command "$input | Tee-Object -FilePath 'step10-%LABEL%-log.txt'"
echo.
echo ===== Finished. The result is saved in step10-%LABEL%-log.txt. You can close this window. =====
pause >nul
exit /b

:inner
echo Load test "%LABEL%". It only tests the Docker copy on THIS computer, never the live website.
echo [1/6] Checking Docker is running...
docker info >nul 2>&1
if errorlevel 1 (
  echo ERROR: Docker is not running. Open Docker Desktop, wait until it says Running, then start this again.
  goto :eof
)
if not exist .env.docker (
  echo ERROR: .env.docker is missing. Run run-step9.bat once first.
  goto :eof
)

echo [2/6] Starting the Docker copy (database + API + website) and making sure it has products...
docker compose -f docker-compose.prod.yml --env-file .env.docker up -d --build
if errorlevel 1 goto fail
docker compose -f docker-compose.prod.yml --env-file .env.docker exec -T api npx prisma db seed
if errorlevel 1 goto fail
if not exist loadtest\results mkdir loadtest\results

echo [3/6] Smoke test: 1 user, 1 round, only to check the script works (the first time Docker downloads k6, about 1 minute)...
docker run --rm --network mini-shop-prod_default -v "%~dp0loadtest:/loadtest" -e BASE_URL=http://api:3000 -e SMOKE=1 -e LABEL=smoke grafana/k6 run /loadtest/shop.js
if errorlevel 1 goto fail

echo [4/6] Load tests: 5, 25, 50 and 100 users, about 45 seconds each, 10 seconds rest in between...
for %%V in (5 25 50 100) do (
  call :runone %%V
  if errorlevel 1 goto fail
)

echo [5/6] Results:
node loadtest\summarize.mjs %LABEL%
if errorlevel 1 goto fail

echo [6/6] Saving to Git (stops if a secret, .env, or a migration is staged)...
git add loadtest README.md server
git diff --cached --name-only | findstr /R /C:"\.env$" /C:"\.env\.docker" /C:"generated/" /C:"\.tmp$" /C:"prisma/migrations"
if not errorlevel 1 goto unsafe
git commit -m "perf: load test results (%LABEL%) and related server changes"
git push
echo RESULT: script finished
goto :eof

:runone
echo.
echo ---- %LABEL%: %1 virtual users (about 45 seconds) ----
start /b "" powershell -NoProfile -Command "Start-Sleep 25; docker stats --no-stream --format '{{.Name}}  CPU {{.CPUPerc}}  MEM {{.MemUsage}}' | Out-File -Encoding ascii loadtest\results\%LABEL%-cpu-%1vu.txt"
docker run --rm --network mini-shop-prod_default -v "%~dp0loadtest:/loadtest" -e BASE_URL=http://api:3000 -e VUS=%1 -e LABEL=%LABEL% grafana/k6 run /loadtest/shop.js
if errorlevel 100 exit /b 1
ping -n 11 127.0.0.1 >nul
exit /b 0

:unsafe
echo ERROR: a secret file or an unexpected migration is staged. Nothing was committed.
git reset
goto :eof

:fail
echo ERROR: a step failed. Read the message above.
goto :eof
