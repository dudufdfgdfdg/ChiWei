@echo off
chcp 65001 >nul
title 28微米计划 - 赤尾红科技
echo 正在启动游戏服务器...
echo.

REM 查找可用的Python
set PYTHON_CMD=""

if exist "C:\Users\MR\.workbuddy\binaries\python\versions\3.13.12\python.exe" (
    set PYTHON_CMD="C:\Users\MR\.workbuddy\binaries\python\versions\3.13.12\python.exe"
) else if exist "C:\Python313\python.exe" (
    set PYTHON_CMD="C:\Python313\python.exe"
) else if exist "C:\Python312\python.exe" (
    set PYTHON_CMD="C:\Python312\python.exe"
) else if exist "C:\Python311\python.exe" (
    set PYTHON_CMD="C:\Python311\python.exe"
) else (
    python --version >nul 2>&1 && set PYTHON_CMD=python
)

if %PYTHON_CMD%=="" (
    echo 错误：未找到Python，请安装Python 3.11或更高版本
    pause
    exit /b 1
)

echo 使用Python: %PYTHON_CMD%
echo.

REM 启动服务器
cd /d "%~dp0"
start "游戏服务器" /min %PYTHON_CMD% -m http.server 8888

REM 等待服务器启动
timeout /t 2 /nobreak >nul

REM 打开浏览器
echo 正在打开游戏...
start http://localhost:8888

echo.
echo 游戏已启动！如果浏览器没有自动打开，请手动访问：
echo http://localhost:8888
echo.
echo 按任意键关闭服务器并退出...
pause >nul

REM 关闭服务器
taskkill /FI "WINDOWTITLE eq 游戏服务器*" /F >nul 2>&1
