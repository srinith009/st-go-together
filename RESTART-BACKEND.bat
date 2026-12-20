@echo off
title st. Go Together - BACKEND
cd /d "%~dp0"
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":4000" ^| findstr "LISTENING"') do taskkill /PID %%a /F >nul 2>&1
timeout /t 1 >nul
node server\index.js
pause
