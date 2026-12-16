@echo off
title Mini Shop API
cd /d "%~dp0server"
echo Starting Mini Shop API...
call npm run dev
echo.
echo The server stopped. Read the message above, then press any key to close.
pause >nul
