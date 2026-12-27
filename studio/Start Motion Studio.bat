@echo off
title Motion Studio
cd /d "%~dp0"
start "" /b node server.js
timeout /t 1 /nobreak >nul
if exist "C:\Program Files\Google\Chrome\Application\chrome.exe" (
  start "" "C:\Program Files\Google\Chrome\Application\chrome.exe" --app=http://127.0.0.1:3456 --window-size=1440,900
) else (
  start "" http://127.0.0.1:3456
)
