@echo off
cd /d "%~dp0"
where npm >nul 2>&1 || (
  echo Установите Node.js: https://nodejs.org/
  pause
  exit /b 1
)

REM Рабочая копия вне OneDrive — надёжный запуск
if exist "C:\Projects\PdfOpen\node_modules\electron\dist\electron.exe" (
  echo Запуск из C:\Projects\PdfOpen...
  cd /d "C:\Projects\PdfOpen"
  call npm run electron:dev
  exit /b %errorlevel%
)

if not exist node_modules (
  echo Установка зависимостей...
  call npm install
)
if not exist node_modules\electron\dist\electron.exe (
  echo Установка Electron...
  call node scripts\install-electron.js
  if errorlevel 1 (
    echo.
    echo Не удалось установить Electron в OneDrive.
    echo Скопируйте папку PdfOpen в C:\Projects\PdfOpen и запустите снова.
    pause
    exit /b 1
  )
)
echo Запуск PdfOpen...
call npm run electron:dev
