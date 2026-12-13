@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  fnm exec --using=24.24.0 node server.js --open
) else (
  node server.js --open
)
if errorlevel 1 pause
