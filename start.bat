@echo off
cd /d "%~dp0"
echo Starting ATS Resume Studio at http://127.0.0.1:3456 ...
start "" http://127.0.0.1:3456
"C:\Program Files\nodejs\node.exe" server.js
pause
