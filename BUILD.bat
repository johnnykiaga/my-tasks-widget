@echo off
title My Tasks - Build Executable
cd /d "%~dp0"

echo ========================================
echo   My Tasks - Build Windows Executable
echo ========================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed or not in PATH.
  echo Download it from https://nodejs.org  (LTS version)
  echo Then run this file again.
  pause
  exit /b 1
)

echo Node.js found:
node -v
npm -v
echo.

echo [1/2] Installing dependencies (first time may take a few minutes)...
call npm install --no-audit --no-fund
if errorlevel 1 (
  echo [ERROR] npm install failed.
  pause
  exit /b 1
)

echo.
echo [2/2] Building portable .exe ...
call npm run dist:portable
if errorlevel 1 (
  echo [ERROR] Build failed.
  pause
  exit /b 1
)

echo.
echo ========================================
echo   BUILD COMPLETE
echo ========================================
echo.
echo Your app is here:
echo   dist\My Tasks-1.0.0-portable.exe
echo.
echo You can copy that file anywhere and run it - no install needed.
echo.
explorer dist
pause
