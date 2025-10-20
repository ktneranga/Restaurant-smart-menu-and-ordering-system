@echo off
REM Setup Script for QR MVP Restaurant System (Windows)
REM This script initializes and starts the development environment

echo.
echo 🚀 Starting Restaurant QR MVP Setup...
echo.

REM Check if Docker is installed
docker --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Docker is not installed. Please install Docker Desktop.
    pause
    exit /b 1
)

echo ✅ Docker is installed

REM Check if Docker Compose is installed
docker-compose --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Docker Compose is not installed. Please install Docker Desktop.
    pause
    exit /b 1
)

echo ✅ Docker Compose is installed
echo.

REM Create .env if it doesn't exist
if not exist .env (
    echo 📝 Creating .env file...
    if exist .env.example (
        copy .env.example .env
    )
)

echo.
echo 🔨 Building Docker images...
docker-compose -f docker-compose.dev.yml build

echo.
echo 🐳 Starting containers...
docker-compose -f docker-compose.dev.yml up -d

echo.
echo ⏳ Waiting for services to be healthy...
timeout /t 10 /nobreak

echo.
echo ✅ All services started!
echo.
echo 📍 Service URLs:
echo    API:   http://localhost:3001
echo    MySQL: localhost:3306
echo    Redis: localhost:6379
echo.
echo 📚 Useful commands:
echo    View logs:      docker-compose -f docker-compose.dev.yml logs -f api
echo    Stop services:  docker-compose -f docker-compose.dev.yml down
echo    MySQL CLI:      docker exec -it restaurant_qr_mysql_dev mysql -u restaurant -p restaurant_qr
echo    Redis CLI:      docker exec -it restaurant_qr_redis_dev redis-cli
echo.
echo 🎯 Test the API:
echo    curl http://localhost:3001/api/health
echo.
echo ✨ Ready to develop!
echo.
pause
