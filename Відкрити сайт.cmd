@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
title Бланк — локальний сайт

if not exist "node_modules\.bin\serve.cmd" (
  echo Встановлюю залежності...
  call npm install
  if errorlevel 1 goto fail
)

if not exist "out\uk\index.html" (
  echo Збираю сайт...
  call npm run build
  if errorlevel 1 goto fail
)

echo Відкриваю http://localhost:4173/uk/
start "" /b powershell -NoProfile -WindowStyle Hidden -Command "$u='http://localhost:4173/uk/'; for($i=0;$i -lt 80;$i++){try{$r=Invoke-WebRequest -UseBasicParsing -Uri $u -TimeoutSec 1;if($r.StatusCode -eq 200){Start-Process $u;exit}}catch{};Start-Sleep -Milliseconds 500}"
echo.
echo Сайт: http://localhost:4173/uk/
echo Закрийте це вікно, щоб зупинити сервер.
echo.
call "node_modules\.bin\serve.cmd" out -l 4173
exit /b 0

:fail
echo.
echo Не вдалося підготувати сайт.
pause
exit /b 1
