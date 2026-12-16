@echo off
title Mini Shop - start everything
cd /d "%~dp0"

echo [1/4] Starting the database (Docker Desktop must be open)...
docker compose up -d
if errorlevel 1 (
  echo ERROR: Docker is not running. Open Docker Desktop, wait until it says running, then run this file again.
  pause
  exit /b 1
)

echo [2/4] Closing any old server or website that is still running...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000 " ^| findstr LISTENING') do taskkill /F /PID %%a >nul 2>&1
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":5173 " ^| findstr LISTENING') do taskkill /F /PID %%a >nul 2>&1

echo [3/4] Starting the API server and the website in two new windows...
start "Mini Shop API (keep open)" cmd /k "cd /d %~dp0server && npm run dev"
start "Mini Shop Website (keep open)" cmd /k "cd /d %~dp0client && npm run dev -- --port 5173 --strictPort"

echo [4/4] Waiting a few seconds, then opening the shop in your browser...
timeout /t 10 /nobreak >nul
start http://localhost:5173
echo.
echo Done. Keep the two new windows open (you can minimise them).
timeout /t 5 /nobreak >nul
