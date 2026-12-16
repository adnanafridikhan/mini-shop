@echo off
title Mini Shop - push README
cd /d "%~dp0"
git add README.md
git commit -m "docs: add load test results to README"
git push
echo.
echo ===== Done. If you see "main -> main" above, the README is on GitHub. =====
pause
