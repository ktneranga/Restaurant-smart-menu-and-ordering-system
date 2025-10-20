@echo off
REM Development environment management script (Windows)
REM Usage: dev.bat [start|stop|logs|clean|reset]

setlocal enabledelayedexpansion

if "%1"=="" (
    echo Usage: %0 [start^|stop^|restart^|logs^|clean^|reset^|build^|status]
    echo.
    echo Commands:
    echo   start    - Start development environment
    echo   stop     - Stop development environment
    echo   restart  - Restart development environment
    echo   logs     - View logs for all services
    echo   clean    - Clean up containers and volumes
    echo   reset    - Reset entire environment with fresh database
    echo   build    - Rebuild Docker images
    echo   status   - Show container status
    exit /b 1
)

if "%1"=="start" (
    echo 🚀 Starting development environment...
    docker-compose -f docker-compose.dev.yml up -d
    echo ✅ Started
    exit /b 0
)

if "%1"=="stop" (
    echo 🛑 Stopping development environment...
    docker-compose -f docker-compose.dev.yml down
    echo ✅ Stopped
    exit /b 0
)

if "%1"=="restart" (
    echo 🔄 Restarting development environment...
    docker-compose -f docker-compose.dev.yml restart
    echo ✅ Restarted
    exit /b 0
)

if "%1"=="logs" (
    docker-compose -f docker-compose.dev.yml logs -f %2%
    exit /b 0
)

if "%1"=="clean" (
    echo 🧹 Cleaning up...
    docker-compose -f docker-compose.dev.yml down -v
    echo ✅ Cleaned
    exit /b 0
)

if "%1"=="reset" (
    echo 🔄 Resetting database...
    docker-compose -f docker-compose.dev.yml down -v
    docker-compose -f docker-compose.dev.yml up -d
    timeout /t 10 /nobreak
    echo ✅ Reset complete
    exit /b 0
)

if "%1"=="build" (
    echo 🔨 Building containers...
    docker-compose -f docker-compose.dev.yml build
    echo ✅ Built
    exit /b 0
)

if "%1"=="status" (
    docker-compose -f docker-compose.dev.yml ps
    exit /b 0
)

echo Unknown command: %1%
exit /b 1
