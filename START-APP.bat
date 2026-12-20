@echo off
title st. Go Together - app server
cd /d "%~dp0"
set ATTEMPT=0
:install
if exist node_modules\react-native-view-shot\package.json goto start
set /a ATTEMPT+=1
echo Installing packages (attempt %ATTEMPT%)... this can take a few minutes.
call npm install --fetch-retries=6 --fetch-retry-mintimeout=20000 --fetch-retry-maxtimeout=120000 --fetch-timeout=600000 --no-audit --no-fund
if exist node_modules\react-native-view-shot\package.json goto start
if %ATTEMPT% GEQ 4 (
  echo.
  echo Install keeps failing: the internet is blocking npm. Switch the laptop to your phone hotspot and run this file again.
  pause
  exit /b
)
echo Network hiccup, retrying in 5 seconds...
timeout /t 5 >nul
goto install
:start
netstat -ano | findstr ":4000" | findstr "LISTENING" >nul && goto backendup
echo Starting backend (Node.js + WebSocket + SQLite) in a new window...
start "st. Go Together - BACKEND" cmd /k node server\index.js
timeout /t 2 >nul
start "" http://localhost:4000
:backendup
echo.
echo ===============================================================
echo  Open Expo Go on your tablet and scan the QR code below.
echo  Laptop and tablet must be on the SAME Wi-Fi / phone hotspot.
echo  Backend dashboard: http://localhost:4000
echo ===============================================================
call node_modules\.bin\expo start --clear
pause
