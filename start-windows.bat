@echo off
rem Starts Figure Cabinet on this computer and opens it in the default browser.
rem Double-click this file. It needs Python: see "Step 2. Install Python" in README.md.
setlocal
title Figure Cabinet
cd /d "%~dp0"

if not exist "index.html" (
  echo.
  echo  This file has to stay in the Figure Cabinet folder, next to index.html.
  echo  Put it back there, then double-click it again.
  echo.
  pause
  exit /b 1
)

echo.
echo  Looking for Python...
echo.
set "PY="
python --version
if not errorlevel 1 set "PY=python"
if not defined PY (
  py --version 2>nul
  if not errorlevel 1 set "PY=py"
)

if not defined PY (
  echo.
  echo  Python is not ready on this computer yet.
  echo.
  echo  1. Open the Microsoft Store and install "Python Install Manager".
  echo  2. Double-click this file again.
  echo.
  echo  README.md explains this under "Step 2. Install Python".
  echo.
  pause
  exit /b 1
)

echo.
echo  Figure Cabinet is starting. Your browser will open in a moment,
echo  at http://localhost:8000/
echo.
echo  Keep this window open while you use the page. To stop, close it.
echo  If Windows asks about the firewall, press Cancel.
echo.
start "" /min cmd /c "ping -n 4 127.0.0.1 >nul & start http://localhost:8000/"
%PY% -m http.server 8000

echo.
echo  The page has stopped. If there is an error above, see
echo  "If something goes wrong" in README.md.
echo.
pause
