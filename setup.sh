#!/bin/bash

# Setup Script for QR MVP Restaurant System
# This script initializes and starts the development environment

set -e

echo "🚀 Starting Restaurant QR MVP Setup..."

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker Desktop."
    exit 1
fi

# Check if Docker Compose is installed
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Desktop."
    exit 1
fi

echo "✅ Docker and Docker Compose are installed"

# Create .env if it doesn't exist
if [ ! -f .env ]; then
    echo "📝 Creating .env file..."
    cp .env.example .env 2>/dev/null || echo ".env not found, using defaults"
fi

echo "🔨 Building Docker images..."
docker-compose -f docker-compose.dev.yml build

echo "🐳 Starting containers..."
docker-compose -f docker-compose.dev.yml up -d

echo "⏳ Waiting for services to be healthy..."
sleep 10

echo "✅ All services started!"
echo ""
echo "📍 Service URLs:"
echo "   API:   http://localhost:3001"
echo "   MySQL: localhost:3306"
echo "   Redis: localhost:6379"
echo ""
echo "📚 Useful commands:"
echo "   View logs:      docker-compose -f docker-compose.dev.yml logs -f api"
echo "   Stop services:  docker-compose -f docker-compose.dev.yml down"
echo "   MySQL CLI:      docker exec -it restaurant_qr_mysql_dev mysql -u restaurant -p restaurant_qr"
echo "   Redis CLI:      docker exec -it restaurant_qr_redis_dev redis-cli"
echo ""
echo "🎯 Test the API:"
echo "   curl http://localhost:3001/api/health"
echo ""
echo "✨ Ready to develop!"
