#!/bin/bash

# Development environment management script
# Usage: ./dev.sh [start|stop|logs|clean|reset]

case "$1" in
  start)
    echo "🚀 Starting development environment..."
    docker-compose -f docker-compose.dev.yml up -d
    echo "✅ Started"
    ;;
  stop)
    echo "🛑 Stopping development environment..."
    docker-compose -f docker-compose.dev.yml down
    echo "✅ Stopped"
    ;;
  restart)
    echo "🔄 Restarting development environment..."
    docker-compose -f docker-compose.dev.yml restart
    echo "✅ Restarted"
    ;;
  logs)
    docker-compose -f docker-compose.dev.yml logs -f "$2"
    ;;
  clean)
    echo "🧹 Cleaning up..."
    docker-compose -f docker-compose.dev.yml down -v
    echo "✅ Cleaned"
    ;;
  reset)
    echo "🔄 Resetting database..."
    docker-compose -f docker-compose.dev.yml down -v
    docker-compose -f docker-compose.dev.yml up -d
    sleep 10
    echo "✅ Reset complete"
    ;;
  build)
    echo "🔨 Building containers..."
    docker-compose -f docker-compose.dev.yml build
    echo "✅ Built"
    ;;
  status)
    docker-compose -f docker-compose.dev.yml ps
    ;;
  *)
    echo "Usage: $0 {start|stop|restart|logs [service]|clean|reset|build|status}"
    echo ""
    echo "Commands:"
    echo "  start    - Start development environment"
    echo "  stop     - Stop development environment"
    echo "  restart  - Restart development environment"
    echo "  logs     - View logs (optionally specify service: api, mysql, redis)"
    echo "  clean    - Clean up containers and volumes"
    echo "  reset    - Reset entire environment with fresh database"
    echo "  build    - Rebuild Docker images"
    echo "  status   - Show container status"
    exit 1
    ;;
esac

exit 0
