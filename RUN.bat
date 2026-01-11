@echo off
REM =====================================================
REM TG LEAD HUNTER PRO - Launcher Script
REM =====================================================

title TG Lead Hunter Pro - Launcher

echo.
echo ========================================
echo    TG LEAD HUNTER PRO - Launcher
echo ========================================
echo.

REM Check if Docker is installed
docker --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Docker is not installed or not in PATH
    echo.
    echo Please install Docker Desktop from:
    echo https://www.docker.com/products/docker-desktop
    echo.
    pause
    exit /b 1
)

REM Check if docker-compose is available
docker-compose --version >nul 2>&1
if errorlevel 1 (
    docker compose version >nul 2>&1
    if errorlevel 1 (
        echo [ERROR] Docker Compose is not available
        pause
        exit /b 1
    )
    set COMPOSE_CMD=docker compose
) else (
    set COMPOSE_CMD=docker-compose
)

echo [INFO] Docker is installed: OK
echo.

REM Check if .env file exists
if not exist .env (
    echo [WARNING] .env file not found!
    echo.
    echo Creating .env from .env.example template...
    copy .env.example .env >nul
    echo.
    echo [IMPORTANT] Please edit .env file and configure:
    echo   - SUPABASE_URL
    echo   - SUPABASE_SERVICE_KEY
    echo   - SUPABASE_ANON_KEY
    echo.
    echo Press any key to open .env file in notepad...
    pause >nul
    notepad .env
    echo.
    echo After configuration, run this script again.
    pause
    exit /b 0
)

echo [INFO] Environment file found: OK
echo.

REM Main menu
:menu
cls
echo.
echo ========================================
echo    TG LEAD HUNTER PRO - Main Menu
echo ========================================
echo.
echo   1. Start All Services (Production)
echo   2. Start with Build (Rebuild containers)
echo   3. Stop All Services
echo   4. View Logs (Real-time)
echo   5. View Status
echo   6. Clean Everything (Remove all containers and volumes)
echo   7. Open Frontend (Browser)
echo   8. Open Backend Health Check (Browser)
echo   9. Shell into Backend Container
echo   10. Shell into Redis Container
echo   0. Exit
echo.
echo ========================================
echo.

set /p choice="Select option [0-10]: "

if "%choice%"=="1" goto start
if "%choice%"=="2" goto build
if "%choice%"=="3" goto stop
if "%choice%"=="4" goto logs
if "%choice%"=="5" goto status
if "%choice%"=="6" goto clean
if "%choice%"=="7" goto open_frontend
if "%choice%"=="8" goto open_backend
if "%choice%"=="9" goto shell_backend
if "%choice%"=="10" goto shell_redis
if "%choice%"=="0" goto exit

echo.
echo [ERROR] Invalid option!
timeout /t 2 >nul
goto menu

REM =====================================================
REM START SERVICES
REM =====================================================
:start
cls
echo.
echo ========================================
echo    Starting All Services...
echo ========================================
echo.

findstr /C:"your-project.supabase.co" .env >nul
if %errorlevel% equ 0 (
    echo [WARNING] Your .env file contains placeholder values.
    echo [WARNING] Please configure valid Supabase credentials.
    echo.
    timeout /t 5
)

echo Removing old containers (if any)...
docker rm -f tg-parser-redis-v2 tg-parser-backend-v2 tg-parser-frontend-v2 2>nul
docker rm -f tg-lead-hunter-redis tg-lead-hunter-backend tg-lead-hunter-frontend 2>nul

echo.
echo Starting services...
%COMPOSE_CMD% up -d

if errorlevel 1 (
    echo.
    echo [ERROR] Failed to start services!
    echo.
    pause
    goto menu
)

echo.
echo ========================================
echo    Services Started Successfully!
echo ========================================
echo.
echo   Frontend: http://localhost:5173
echo   Backend:  http://localhost:8000
echo   Health:   http://localhost:8000/health
echo   Status:   http://localhost:8000/api/status
echo   Redis:    localhost:6379
echo.
echo Press any key to return to menu...
pause >nul
goto menu

REM =====================================================
REM BUILD AND START
REM =====================================================
:build
cls
echo.
echo ========================================
echo    Building and Starting Services...
echo ========================================
echo.
echo This may take a few minutes on first run...
echo.

findstr /C:"your-project.supabase.co" .env >nul
if %errorlevel% equ 0 (
    echo [WARNING] Your .env file contains placeholder values.
    echo [WARNING] Please configure valid Supabase credentials.
    echo.
)

echo Cleaning up old containers...
%COMPOSE_CMD% down 2>nul

echo.
echo Building and starting...
%COMPOSE_CMD% up -d --build

if errorlevel 1 (
    echo.
    echo [ERROR] Failed to build services!
    echo.
    echo Showing logs:
    %COMPOSE_CMD% logs --tail=50
    echo.
    pause
    goto menu
)

echo.
echo ========================================
echo    Build Complete!
echo ========================================
echo.
echo   Frontend: http://localhost:5173
echo   Backend:  http://localhost:8000
echo   Health:   http://localhost:8000/health
echo.
echo Press any key to return to menu...
pause >nul
goto menu

REM =====================================================
REM STOP SERVICES
REM =====================================================
:stop
cls
echo.
echo ========================================
echo    Stopping All Services...
echo ========================================
echo.

%COMPOSE_CMD% down

echo.
echo [INFO] All services stopped!
echo.
echo Press any key to return to menu...
pause >nul
goto menu

REM =====================================================
REM VIEW LOGS
REM =====================================================
:logs
cls
echo.
echo ========================================
echo    Real-time Logs
echo ========================================
echo.
echo Press Ctrl+C to stop viewing logs
echo.
echo.

%COMPOSE_CMD% logs -f

goto menu

REM =====================================================
REM VIEW STATUS
REM =====================================================
:status
cls
echo.
echo ========================================
echo    Services Status
echo ========================================
echo.

%COMPOSE_CMD% ps

echo.
echo ========================================
echo    Docker Images
echo ========================================
echo.

docker images | findstr "tg-lead-hunter"

echo.
echo ========================================
echo    Docker Volumes
echo ========================================
echo.

docker volume ls | findstr "tg-lead-hunter"

echo.
echo Press any key to return to menu...
pause >nul
goto menu

REM =====================================================
REM CLEAN EVERYTHING
REM =====================================================
:clean
cls
echo.
echo ========================================
echo    WARNING: Clean Everything
echo ========================================
echo.
echo This will remove:
echo   - All containers
echo   - All volumes (Redis data will be lost!)
echo   - All images
echo   - All networks
echo.
echo Telegram sessions in Supabase will NOT be deleted.
echo.

set /p confirm="Are you sure? (yes/no): "

if /i not "%confirm%"=="yes" (
    echo.
    echo [INFO] Cleanup cancelled.
    timeout /t 2 >nul
    goto menu
)

echo.
echo Stopping and removing containers...
%COMPOSE_CMD% down -v

echo.
echo Removing images...
for /f "tokens=3" %%i in ('docker images ^| findstr "tg-parser"') do (
    docker rmi %%i 2>nul
)
for /f "tokens=3" %%i in ('docker images ^| findstr "tg-lead-hunter"') do (
    docker rmi %%i 2>nul
)

echo.
echo Removing dangling images...
docker image prune -f

echo.
echo [INFO] Cleanup complete!
echo.
echo Press any key to return to menu...
pause >nul
goto menu

REM =====================================================
REM OPEN FRONTEND
REM =====================================================
:open_frontend
cls
echo.
echo [INFO] Opening frontend in browser...
start http://localhost:5173
timeout /t 2 >nul
goto menu

REM =====================================================
REM OPEN BACKEND HEALTH CHECK
REM =====================================================
:open_backend
cls
echo.
echo [INFO] Opening backend health check in browser...
start http://localhost:8000/health
timeout /t 2 >nul
goto menu

REM =====================================================
REM SHELL INTO BACKEND
REM =====================================================
:shell_backend
cls
echo.
echo ========================================
echo    Backend Container Shell
echo ========================================
echo.
echo Type 'exit' to leave shell
echo.

docker exec -it tg-parser-backend-v2 /bin/sh

goto menu

REM =====================================================
REM SHELL INTO REDIS
REM =====================================================
:shell_redis
cls
echo.
echo ========================================
echo    Redis Container Shell
echo ========================================
echo.
echo Type 'exit' to leave shell
echo.
echo Useful commands:
echo   PING         - Test connection
echo   INFO         - Redis info
echo   KEYS *       - List all keys
echo   MONITOR      - Monitor real-time commands
echo.

docker exec -it tg-parser-redis-v2 redis-cli

goto menu

REM =====================================================
REM EXIT
REM =====================================================
:exit
cls
echo.
echo ========================================
echo    TG Lead Hunter Pro
echo ========================================
echo.
echo Thank you for using TG Lead Hunter Pro!
echo.
timeout /t 2 >nul
exit /b 0
