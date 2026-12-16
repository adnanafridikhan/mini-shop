@echo off
title Mini Shop - Phase 9 Docker
cd /d "%~dp0"
if "%~1"=="inner" goto inner
cmd /c ""%~f0" inner" 2>&1 | powershell -NoProfile -Command "$input | Tee-Object -FilePath 'step9-log.txt'"
echo.
echo ===== Finished. The result is saved in step9-log.txt. You can close this window. =====
pause >nul
exit /b

:inner
echo [1/8] Checking Docker is running (Docker Desktop must be open)...
docker info >nul 2>&1
if errorlevel 1 (
  echo ERROR: Docker is not running. Open Docker Desktop, wait until it says Running, then start this again.
  goto :eof
)

echo [2/8] Making secret passwords for this test copy (kept in .env.docker, never sent to Git)...
set NEEDNEW=1
if exist .env.docker (
  findstr /R /C:"^JWT_SECRET=[0-9a-f][0-9a-f][0-9a-f][0-9a-f]*" .env.docker >nul 2>&1
  if not errorlevel 1 set NEEDNEW=0
)
if "%NEEDNEW%"=="0" (
  echo .env.docker already exists and looks good - keeping it.
) else (
  powershell -NoProfile -Command "$r=New-Object System.Security.Cryptography.RNGCryptoServiceProvider; $g={ $b=New-Object byte[] 32; $r.GetBytes($b); [BitConverter]::ToString($b).Replace('-','').ToLower() }; Set-Content -Encoding ascii -Path .env.docker -Value @(('POSTGRES_PASSWORD='+(& $g)), ('JWT_SECRET='+(& $g)))"
  if errorlevel 1 goto fail
  findstr /R /C:"^JWT_SECRET=[0-9a-f][0-9a-f][0-9a-f][0-9a-f]*" .env.docker >nul 2>&1
  if errorlevel 1 goto fail
  echo Created .env.docker
)

echo [3/8] Building the server image and the website image (the first time takes a few minutes)...
docker compose -f docker-compose.prod.yml --env-file .env.docker build
if errorlevel 1 goto fail

echo [4/8] Starting database + API + website...
docker compose -f docker-compose.prod.yml --env-file .env.docker up -d
if errorlevel 1 goto fail

echo [5/8] Adding the 10 demo products...
docker compose -f docker-compose.prod.yml --env-file .env.docker exec -T api npx prisma db seed
if errorlevel 1 goto fail

echo [6/8] Testing the Docker copy of the shop...
node step9-check.mjs
if errorlevel 1 goto failshow

echo [7/8] Image sizes and running containers...
docker images --filter "reference=mini-shop-prod*"
docker compose -f docker-compose.prod.yml --env-file .env.docker ps

echo [8/8] Saving to Git (stops if a secret, .env, or a migration is staged)...
git add server client docker-compose.prod.yml .gitignore
git diff --cached --name-only | findstr /R /C:"\.env$" /C:"\.env\.docker" /C:"generated/" /C:"\.tmp$" /C:"prisma/migrations"
if not errorlevel 1 goto unsafe
git commit -m "feat: add Dockerfiles, nginx config and production-like docker compose"
git push
echo RESULT: script finished. The Docker copy is still running: open http://localhost:8080
goto :eof

:unsafe
echo ERROR: a secret file or an unexpected migration is staged. Nothing was committed.
git reset
goto :eof

:failshow
echo ----- API log (last lines) -----
docker compose -f docker-compose.prod.yml --env-file .env.docker logs --tail 40 api
:fail
echo ERROR: a step failed. Read the message above.
goto :eof
