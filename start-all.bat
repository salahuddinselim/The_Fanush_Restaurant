@echo off
title The Fanus Restaurant Full-Stack
echo ==========================================================
echo Starting The Fanus Restaurant Backend and Frontend...
echo Backend:  http://localhost:8001
echo Frontend: http://localhost:4200 (Mobile-Ready)
echo ==========================================================
cd /d "%~dp0backend"
set "PY=python"
if exist ".venv\Scripts\python.exe" set "PY=%~dp0backend\.venv\Scripts\python.exe"
rem Seeding resets the admin password, so only do it for a brand-new database.
if not exist restaurant.db (
  set /p "ADMIN_INIT_PASSWORD=Choose a CMS admin password [12+ characters: upper, lower, number and special character]: "
  "%PY%" seed.py
  set "ADMIN_INIT_PASSWORD="
)
start "Fanus API (Port 8001)" /d "%~dp0backend" cmd /k ""%PY%" -m uvicorn app.main:app --host 0.0.0.0 --port 8001"
cd /d "%~dp0frontend"
npm start
