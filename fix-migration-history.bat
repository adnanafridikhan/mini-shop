@echo off
title Mini Shop - fix migration history
cd /d "%~dp0"
if "%~1"=="inner" goto inner
cmd /c ""%~f0" inner" 2>&1 | powershell -NoProfile -Command "$input | Tee-Object -FilePath 'fix-history-log.txt'"
echo.
echo ===== Finished. The result is saved in fix-history-log.txt. You can close this window. =====
pause >nul
exit /b

:inner
echo [1/2] Removing the empty drift_check entry from the database history...
docker exec mini-shop-db psql -U minishop -d minishop -c "DELETE FROM _prisma_migrations WHERE migration_name LIKE '%%drift_check';"
if errorlevel 1 goto fail
docker exec mini-shop-db psql -U minishop -d minishop -c "SELECT migration_name FROM _prisma_migrations ORDER BY started_at;"

echo [2/2] Checking that the database history now matches the project folder...
cd server
call npx prisma migrate status
goto :eof

:fail
echo ERROR: a step failed. Read the message above.
goto :eof
