@echo off
title Mini Shop - add render.yaml
cd /d "%~dp0"
git add render.yaml
git diff --cached --name-only
git commit -m "feat: add Render blueprint (database, API, website)"
git push
echo.
echo ===== Done. If you see "main -> main" above, render.yaml is on GitHub. =====
pause
