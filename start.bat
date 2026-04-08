@echo off
title AI Skill Gap Analyzer

echo.
echo  ==========================================
echo   AI Skill Gap Analyzer - Starting Up...
echo  ==========================================
echo.

:: Start Backend
echo  [1/2] Starting Backend (FastAPI on port 8000)...
start "Backend - FastAPI" cmd /k "cd /d "%~dp0" && uvicorn backend.app:app --host 127.0.0.1 --port 8000 --reload"

:: Wait for backend to initialize
ping -n 4 127.0.0.1 > nul

:: Start Frontend
echo  [2/2] Starting Frontend (Vite dev server)...
start "Frontend - Vite" cmd /k "cd /d "%~dp0frontend" && npm run dev"

:: Wait for frontend to initialize
ping -n 4 127.0.0.1 > nul

:: Open browser
echo.
echo  Opening browser...
start http://localhost:5173

echo.
echo  ==========================================
echo   Both servers are running!
echo   Backend  : http://localhost:8000
echo   Frontend : http://localhost:5173
echo   API Docs : http://localhost:8000/docs
echo  ==========================================
echo.
echo  Close the Backend and Frontend windows to stop the servers.
echo.
pause
