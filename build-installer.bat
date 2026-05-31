@echo off
cd /d "%~dp0"
where npm >nul 2>&1 || (
  echo Установите Node.js: https://nodejs.org/
  pause
  exit /b 1
)

REM Сборка из C:\Projects надежнее, чем из OneDrive
if exist "C:\Projects\PdfOpen\package.json" (
  cd /d "C:\Projects\PdfOpen"
)

if not exist node_modules\electron\dist\electron.exe (
  echo Установка Electron...
  call node scripts\install-electron.js
)

echo Сборка установщика PdfOpen...
set CSC_IDENTITY_AUTO_DISCOVERY=false
call npm run electron:build
if errorlevel 1 (
  echo.
  echo Ошибка сборки. См. инструкцию в README.md
  pause
  exit /b 1
)

echo.
echo Готово!
echo Установщик: release\PdfOpen Setup 1.0.0.exe
echo Или portable: release\PdfOpen 1.0.0.exe
explorer release
pause
