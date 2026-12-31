@echo off
chcp 65001 >nul
title Nite Deck
cd /d "%~dp0"
curl.exe -s -o nul http://localhost:7788/
if not errorlevel 1 (
  start "" http://localhost:7788/ghep
  exit /b
)
where node >nul 2>&1
if errorlevel 1 (
  echo Chưa có Node.js. Tải bản LTS ở https://nodejs.org, cài xong thì mở lại tệp này.
  pause
  exit /b 1
)
node -e "process.exit(parseInt(process.versions.node)<20?1:0)"
if errorlevel 1 (
  echo Node.js cũ quá, cần bản 20 trở lên. Tải ở https://nodejs.org
  pause
  exit /b 1
)
echo Nite Deck đang chạy. Thu nhỏ cửa sổ này lại, đóng nó là tắt Nite Deck.
echo Windows hỏi về tường lửa thì chọn mạng Riêng tư (Private) rồi bấm cho phép.
start "" /b cmd /c "ping -n 3 127.0.0.1 >nul & start http://localhost:7788/ghep"
node may-chu.mjs
echo.
echo Nite Deck đã dừng.
pause
