@echo off
title Student Tribe - APK build
cd /d "%~dp0"
set EAS_NO_VCS=1
set EXPO_TOKEN=
if exist expo-token.txt set /p EXPO_TOKEN=<expo-token.txt
if "%EXPO_TOKEN%"=="" (
  echo expo-token.txt is empty. Paste your token, save, run again.
  notepad expo-token.txt
  pause
  exit /b
)
echo Building... progress is written to build-log.txt (Claude is watching it).
echo ==== whoami ==== > build-log.txt
call npx --yes eas-cli@latest whoami >> build-log.txt 2>&1
echo ==== init ==== >> build-log.txt
call npx --yes eas-cli@latest init --non-interactive --force >> build-log.txt 2>&1
echo ==== build ==== >> build-log.txt
call npx --yes eas-cli@latest build -p android --profile preview --non-interactive --no-wait >> build-log.txt 2>&1
echo ==== finished ==== >> build-log.txt
type build-log.txt
pause
