@echo off
title Mini Shop - Step 3 login
cd /d "%~dp0"
if "%~1"=="inner" goto inner
cmd /c ""%~f0" inner" 2>&1 | powershell -NoProfile -Command "$input | Tee-Object -FilePath 'step3-log.txt'"
echo.
echo ===== Finished. The result is saved in step3-log.txt. You can close this window. =====
pause >nul
exit /b

:inner
echo [1/6] Stopping any old server on port 3000...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000 " ^| findstr LISTENING') do taskkill /F /PID %%a >nul 2>&1

echo [2/6] Installing the token library (jsonwebtoken)...
cd server
call npm install jsonwebtoken@9
if errorlevel 1 goto fail
call npm install -D @types/jsonwebtoken@9
if errorlevel 1 goto fail
echo --- TypeScript check (no output below means OK)
call npx tsc --noEmit
if errorlevel 1 goto fail
cd ..

echo [3/6] Starting the server in a new window (keep that window open)...
start "Mini Shop API" cmd /k "cd /d %~dp0server && npm run dev"
timeout /t 12 /nobreak >nul

echo [4/6] Testing login...
set EMAIL=login%RANDOM%%RANDOM%@example.com
curl -s -o nul -X POST http://localhost:3000/api/auth/register -H "Content-Type: application/json" -d "{\"name\":\"Login Test\",\"email\":\"%EMAIL%\",\"password\":\"Secret123\"}"
echo --- A) right password (expect 200 and a token)
curl -s -o login.tmp -w "  HTTP %%{http_code}\n" -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d "{\"email\":\"%EMAIL%\",\"password\":\"Secret123\"}"
powershell -NoProfile -Command "$t=(Get-Content login.tmp -Raw | ConvertFrom-Json).token; Set-Content -NoNewline -Path token.tmp -Value $t; Write-Host ('  token length: ' + $t.Length)"
echo --- B) wrong password (expect 401)
curl -s -w "  HTTP %%{http_code}\n" -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d "{\"email\":\"%EMAIL%\",\"password\":\"Wrong1234\"}"
echo --- C) unknown email (expect 401, same message)
curl -s -w "  HTTP %%{http_code}\n" -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d "{\"email\":\"nobody%RANDOM%@example.com\",\"password\":\"Wrong1234\"}"
echo --- D) /me with the token (expect 200 and your user)
powershell -NoProfile -Command "$t=Get-Content token.tmp -Raw; curl.exe -s -w '  HTTP %%{http_code}' -H ('Authorization: Bearer ' + $t) http://localhost:3000/api/auth/me; Write-Host ''"
echo --- E) /me without a token (expect 401)
curl -s -w "  HTTP %%{http_code}\n" http://localhost:3000/api/auth/me
echo --- F) /me with a fake token (expect 401)
curl -s -w "  HTTP %%{http_code}\n" -H "Authorization: Bearer abc.def.ghi" http://localhost:3000/api/auth/me
echo --- G) products still work
curl -s -o nul -w "  HTTP %%{http_code}\n" http://localhost:3000/api/products
del login.tmp token.tmp >nul 2>&1

echo [5/6] Checking the website builds...
cd client
call npm run build
if errorlevel 1 goto fail
call npm run lint
if errorlevel 1 goto fail
cd ..

echo [6/6] Saving to Git (stops if a secret or .env file is staged)...
git add server client
git diff --cached --name-only | findstr /R /C:"\.env$" /C:"generated/" /C:"\.tmp$"
if not errorlevel 1 goto unsafe
git commit -m "feat: add login, JWT tokens and /me endpoint"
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
