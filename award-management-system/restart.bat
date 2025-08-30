@echo off
echo Award Management System - 服务重启脚本
echo.
echo Now stop all services...

REM 停止占用端口的进程
for /f "tokens=5" %%a in ('netstat -aon ^| find ":8000" ^| find "LISTENING"') do (
    echo stopping backend server PID: %%a
    taskkill /f /pid %%a >nul 2>&1
)

for /f "tokens=5" %%a in ('netstat -aon ^| find ":3000" ^| find "LISTENING"') do (
    echo stopping frontend PID: %%a
    taskkill /f /pid %%a >nul 2>&1
)

echo wait for all services stopped complete...
timeout /t 2 /nobreak >nul

echo.
echo starting services...
echo.

REM 启动后端服务
echo starting backend ...
start "Backend Server" cmd /k "cd /d %~dp0backend && npm run dev"

REM 等待后端启动
timeout /t 3 /nobreak >nul

REM 启动前端服务
echo starting frontend ...
start "Frontend Server" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo starting complete...
echo Backeng address: http://localhost:8000
echo Frontend address: http://localhost:3000
echo.
echo Press any to quit...
pause >nul