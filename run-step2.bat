@echo off
title Mini Shop - Step 2 setup
cd /d "%~dp0"
if "%~1"=="inner" goto inner
cmd /c ""%~f0" inner" 2>&1 | powershell -NoProfile -Command "$input | Tee-Object -FilePath 'step2-log.txt'"
echo.
echo ===== Finished. The result is saved in step2-log.txt. You can close this window. =====
pause >nul
exit /b

:inner
echo [1/6] Stopping any old server on port 3000...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000 " ^| findstr LISTENING') do taskkill /F /PID %%a >nul 2>&1

echo [2/6] Installing packages and generating the database client...
cd server
call npm install
if errorlevel 1 goto fail
call npx prisma generate
if errorlevel 1 goto fail
cd ..

echo [3/6] Starting the server in a new window (keep that window open)...
start "Mini Shop API" cmd /k "cd /d %~dp0server && npm run dev"
timeout /t 12 /nobreak >nul

echo [4/6] Testing the register endpoint...
set EMAIL=test%RANDOM%%RANDOM%@example.com
echo --- A) new user (expect 201)
curl -s -w "  HTTP %%{http_code}\n" -X POST http://localhost:3000/api/auth/register -H "Content-Type: application/json" -d "{\"name\":\"Test User\",\"email\":\"%EMAIL%\",\"password\":\"Secret123\"}"
echo --- B) same email again (expect 409)
curl -s -w "  HTTP %%{http_code}\n" -X POST http://localhost:3000/api/auth/register -H "Content-Type: application/json" -d "{\"name\":\"Test User\",\"email\":\"%EMAIL%\",\"password\":\"Secret123\"}"
echo --- C) short password (expect 400)
curl -s -w "  HTTP %%{http_code}\n" -X POST http://localhost:3000/api/auth/register -H "Content-Type: application/json" -d "{\"name\":\"Test User\",\"email\":\"other%RANDOM%@example.com\",\"password\":\"abc\"}"
echo --- D) products still work
curl -s -o nul -w "  HTTP %%{http_code}\n" http://localhost:3000/api/products

echo [5/6] Looking inside the database (the hash must start with $2b$12$)...
docker exec mini-shop-db psql -U minishop -d minishop -c "SELECT id, email, role, left(\"passwordHash\", 7) AS hash_start FROM \"User\" ORDER BY id;"

echo [6/6] Saving to Git (only the server folder; stops if a .env file is staged)...
git add server
git diff --cached --name-only | findstr /R /C:"\.env$" /C:"generated/"
if not errorlevel 1 goto unsafe
git commit -m "feat: add users table and register endpoint"
git push
echo RESULT: script finished
goto :eof

:unsafe
echo ERROR: a secret or generated file is staged. Nothing was committed.
git reset
goto :eof

:fail
echo ERROR: a step failed. Read the message above.
goto :eof
