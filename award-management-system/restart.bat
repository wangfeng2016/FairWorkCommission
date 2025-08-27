@echo off
echo Award Management System - 服务重启脚本
echo.
echo 正在停止现有服务...

REM 停止占用端口的进程
for /f "tokens=5" %%a in ('netstat -aon ^| find ":8000" ^| find "LISTENING"') do (
    echo 停止后端进程 PID: %%a
    taskkill /f /pid %%a >nul 2>&1
)

for /f "tokens=5" %%a in ('netstat -aon ^| find ":3000" ^| find "LISTENING"') do (
    echo 停止前端进程 PID: %%a
    taskkill /f /pid %%a >nul 2>&1
)

echo 等待进程完全停止...
timeout /t 2 /nobreak >nul

echo.
echo 正在启动服务...
echo.

REM 启动后端服务
echo 启动后端服务...
start "Backend Server" cmd /k "cd /d %~dp0backend && npm run dev"

REM 等待后端启动
timeout /t 3 /nobreak >nul

REM 启动前端服务
echo 启动前端服务...
start "Frontend Server" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo 服务启动完成！
echo 后端地址: http://localhost:8000
echo 前端地址: http://localhost:3000
echo.
echo 按任意键退出...
pause >nul