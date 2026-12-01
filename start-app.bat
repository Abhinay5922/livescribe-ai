@echo off
echo ================================================
echo   LectureAI - Smart Notes Generator
echo   No database needed - files saved locally!
echo ================================================
echo.

echo [1/2] Starting Backend (port 5000)...
start "LectureAI Backend" cmd /k "cd /d "%~dp0backend" && npm run dev"

timeout /t 3 /nobreak >nul

echo [2/2] Starting Frontend (port 3000)...
start "LectureAI Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"

timeout /t 5 /nobreak >nul

echo.
echo ================================================
echo   App is ready at: http://localhost:3000
echo   Notes saved at:  backend\data\lectures\
echo ================================================
echo.
start http://localhost:3000
