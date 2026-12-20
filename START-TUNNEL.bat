@echo off
title st. Go Together - tunnel
cd /d "%~dp0"
if not exist node_modules\expo\package.json (
  echo Run START-APP.bat first so packages are installed.
  pause
  exit /b
)
echo If asked to install @expo/ngrok, type y and press Enter.
call node_modules\.bin\expo start --tunnel --clear
pause
