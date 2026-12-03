@echo off
setlocal DisableDelayedExpansion
set "MQ_NODE="
for /f "delims=" %%N in ('where.exe $PATH:node.exe 2^>nul') do if not defined MQ_NODE set "MQ_NODE=%%N"
if not defined MQ_NODE (
  echo Node.js 22 is required. Install it from nodejs.org and reopen this file.
  pause
  exit /b 1
)
"%MQ_NODE%" -e "process.exit(Math.max(0, 22 - Number(process.versions.node.split('.')[0])))"
if errorlevel 1 (
  echo Node.js 22 or later is required. Update Node.js and reopen this file.
  pause
  exit /b 1
)
if not exist "%~dp0start.mjs" (
  echo Extract the entire ZIP into one folder, then open this file in that folder.
  pause
  exit /b 1
)
echo MindQuiz will check the files and print a local address. Press Ctrl+C to stop.
"%MQ_NODE%" "%~dp0start.mjs"
set "MQ_EXIT=%ERRORLEVEL%"
if not "%MQ_EXIT%"=="0" pause
exit /b %MQ_EXIT%
