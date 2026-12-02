@echo off
title Kalaikoodam Fibre - LAN Server
echo ====================================================
echo   Starting Kalaikoodam Fibre (WiFi LAN Mode)
echo ====================================================
cd /d "%~dp0"
set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"
if not exist "frontend\dist\index.html" (
  echo Building frontend production bundle...
  call npm --prefix frontend run build
)
node backend\server.js
pause
