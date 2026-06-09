@echo off
title Helm - local server
cd /d "%~dp0web"

echo ===============================================
echo   Starting Helm...
echo   A browser tab will open in a few seconds.
echo   Leave THIS window open while you use the app.
echo   Close this window to stop the server.
echo ===============================================
echo.

rem open the browser a few seconds after the server starts
start "" cmd /c "timeout /t 6 >nul && start http://localhost:3000"

npm run dev
