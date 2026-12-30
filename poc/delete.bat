@echo off
setlocal
if "%~1"=="" (
  echo Usage: poc\delete.bat ^<id^>
  exit /b 1
)
set "ID=%~1"

curl.exe -i -X DELETE "http://localhost:3001/poc/api/v1/appointments/delete?id=%ID%"
echo.
