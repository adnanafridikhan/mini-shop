@echo off
title Mini Shop - fill the live database
cd /d "%~dp0server"
echo This adds the 10 demo products to your LIVE Render database.
echo Get the address in Render: mini-shop-db ^> Connections ^> "External Database URL" ^> copy.
echo (Right-click in this window to paste. The address is NOT saved anywhere.)
echo.
set /p DBURL=Paste the External Database URL here and press Enter: 
if "%DBURL%"=="" goto empty
echo %DBURL%| findstr /C:"?" >nul
if errorlevel 1 (set "DATABASE_URL=%DBURL%?sslmode=no-verify") else (set "DATABASE_URL=%DBURL%&sslmode=no-verify")
echo.
call npx prisma db seed
echo.
echo ===== Finished. If you see "Seeded 4 categories and 10 products" the live shop has products. =====
set DBURL=
set DATABASE_URL=
pause
exit /b
:empty
echo Nothing was pasted. Nothing was changed.
pause
