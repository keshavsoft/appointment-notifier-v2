@echo off
setlocal
if "%~1"=="" (
  echo Usage: poc\update.bat ^<id^> [patientName] [mobile]
  exit /b 1
)
set "ID=%~1"
set "NAME=%~2"
if "%NAME%"=="" set "NAME=Updated Patient"
set "MOBILE=%~3"
if "%MOBILE%"=="" set "MOBILE=9999988888"

curl.exe -i -X PATCH "http://localhost:3001/poc/api/v1/appointments/update?id=%ID%" -H "Content-Type: application/json" -d "{\"patientName\":\"%NAME%\",\"mobile\":\"%MOBILE%\"}"
echo.
