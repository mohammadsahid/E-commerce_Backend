@echo off
echo Stopping any existing Node processes on port 4000...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :4000') do taskkill /F /PID %%a 2>nul

echo.
echo Starting backend server...
npm run dev