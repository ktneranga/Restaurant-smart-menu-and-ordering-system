╔════════════════════════════════════════════════════════════════════════╗
║                   RESTAURANT QR MVP - QUICK REFERENCE                  ║
╚════════════════════════════════════════════════════════════════════════╝

🚀 GETTING STARTED (WINDOWS)
┌─────────────────────────────────────────────────────────────────────────┐
│ 1. Open PowerShell in project folder                                   │
│ 2. Run: .\setup.bat                                                     │
│ 3. Wait for "✨ Ready to develop!"                                      │
│ 4. Test: curl http://localhost:3001/api/health                          │
│ 5. Celebrate! 🎉                                                        │
└─────────────────────────────────────────────────────────────────────────┘

🚀 GETTING STARTED (LINUX/MAC)
┌─────────────────────────────────────────────────────────────────────────┐
│ 1. chmod +x setup.sh dev.sh                                             │
│ 2. ./setup.sh                                                           │
│ 3. Wait for "✨ Ready to develop!"                                      │
│ 4. Test: curl http://localhost:3001/api/health                          │
│ 5. Celebrate! 🎉                                                        │
└─────────────────────────────────────────────────────────────────────────┘

📱 SYSTEM FLOW
┌─────────────────────────────────────────────────────────────────────────┐
│ Customer scans QR                                                       │
│   ↓                                                                      │
│ Backend generates UUID token                                            │
│   ├─ Store in MySQL                                                     │
│   ├─ Cache in Redis                                                     │
│   └─ Redirect to web app                                                │
│   ↓                                                                      │
│ Web app shows form (token verified)                                     │
│   ↓                                                                      │
│ Customer submits order                                                  │
│   ├─ Verify token                                                       │
│   ├─ Save order to MySQL                                                │
│   ├─ Mark token as expired                                              │
│   └─ Remove from Redis                                                  │
│   ↓                                                                      │
│ Success! Can scan again for new order                                   │
└─────────────────────────────────────────────────────────────────────────┘

🔗 API ENDPOINTS
┌─────────────────────────────────────────────────────────────────────────┐
│ GET    /api/scan/:tableId                                               │
│        → Generate token, redirect to web app                            │
│                                                                         │
│ GET    /api/verify-token/:token                                         │
│        → Check if token is valid                                        │
│                                                                         │
│ POST   /api/submit-form                                                 │
│        → Submit order with token and form data                          │
│                                                                         │
│ GET    /api/submissions/:tableId                                        │
│        → Get all orders for a table                                     │
│                                                                         │
│ GET    /api/health                                                      │
│        → System health check                                            │
└─────────────────────────────────────────────────────────────────────────┘

💻 DAILY COMMANDS (WINDOWS)
┌─────────────────────────────────────────────────────────────────────────┐
│ .\dev.bat start          → Start all services                           │
│ .\dev.bat stop           → Stop all services                            │
│ .\dev.bat restart        → Restart services                             │
│ .\dev.bat logs api       → View API logs                                │
│ .\dev.bat status         → Show container status                        │
│ .\dev.bat reset          → Reset database                               │
│ .\dev.bat clean          → Remove containers and volumes                │
└─────────────────────────────────────────────────────────────────────────┘

💻 DAILY COMMANDS (LINUX/MAC)
┌─────────────────────────────────────────────────────────────────────────┐
│ ./dev.sh start           → Start all services                           │
│ ./dev.sh stop            → Stop all services                            │
│ ./dev.sh restart         → Restart services                             │
│ ./dev.sh logs api        → View API logs                                │
│ ./dev.sh status          → Show container status                        │
│ ./dev.sh reset           → Reset database                               │
│ ./dev.sh clean           → Remove containers and volumes                │
└─────────────────────────────────────────────────────────────────────────┘

🧪 TEST THE SYSTEM
┌─────────────────────────────────────────────────────────────────────────┐
│ # Health Check                                                          │
│ curl http://localhost:3001/api/health                                   │
│                                                                         │
│ # Generate Token (scan QR)                                              │
│ curl http://localhost:3001/api/scan/table-5                             │
│                                                                         │
│ # Verify Token                                                          │
│ curl http://localhost:3001/api/verify-token/YOUR-TOKEN                  │
│                                                                         │
│ # Submit Order                                                          │
│ curl -X POST http://localhost:3001/api/submit-form \                    │
│   -H "Content-Type: application/json" \                                 │
│   -d '{"token":"YOUR-TOKEN","formData":{"items":[]}}'                   │
│                                                                         │
│ # Get Orders for Table                                                  │
│ curl http://localhost:3001/api/submissions/table-5                      │
└─────────────────────────────────────────────────────────────────────────┘

📊 SERVICE PORTS
┌─────────────────────────────────────────────────────────────────────────┐
│ API               → http://localhost:3001                               │
│ MySQL             → localhost:3306                                      │
│ Redis             → localhost:6379                                      │
│ Web Frontend      → http://localhost:3000 (placeholder)                │
└─────────────────────────────────────────────────────────────────────────┘

🗄️ DATABASE COMMANDS
┌─────────────────────────────────────────────────────────────────────────┐
│ # Access MySQL CLI                                                      │
│ docker exec -it restaurant_qr_mysql_dev mysql \                         │
│   -u restaurant -ppassword restaurant_qr                                │
│                                                                         │
│ # Access Redis CLI                                                      │
│ docker exec -it restaurant_qr_redis_dev redis-cli                       │
│                                                                         │
│ # View all sessions                                                     │
│ SELECT * FROM sessions;                                                │
│                                                                         │
│ # View all orders                                                       │
│ SELECT * FROM submissions;                                              │
│                                                                         │
│ # Orders for specific table                                             │
│ SELECT * FROM submissions WHERE table_id = 'table-5';                   │
└─────────────────────────────────────────────────────────────────────────┘

📁 KEY FILES
┌─────────────────────────────────────────────────────────────────────────┐
│ api/src/index.ts         → Main API implementation (180 lines)          │
│ docker-compose.dev.yml   → Development setup with hot reload            │
│ docker-compose.yml       → Production setup                             │
│ web/order.html           → Complete order form template                 │
│ .env                     → Configuration variables                      │
│ README.md                → Project overview                             │
│ QUICKSTART.md            → 5-minute setup guide                         │
│ ARCHITECTURE.md          → Technical details                            │
│ TESTING.md               → API testing examples                         │
│ SYSTEM_OVERVIEW.md       → Complete system documentation                │
└─────────────────────────────────────────────────────────────────────────┘

⚙️ ENVIRONMENT VARIABLES (.env)
┌─────────────────────────────────────────────────────────────────────────┐
│ NODE_ENV=development                                                    │
│ PORT=3001                                                               │
│ MYSQL_USER=restaurant                                                   │
│ MYSQL_PASSWORD=password                                                 │
│ MYSQL_DATABASE=restaurant_qr                                            │
│ REDIS_HOST=redis                                                        │
│ REDIS_PORT=6379                                                         │
│ WEB_APP_URL=http://localhost:3000                                       │
└─────────────────────────────────────────────────────────────────────────┘

🔥 HOT RELOAD
┌─────────────────────────────────────────────────────────────────────────┐
│ 1. Edit api/src/index.ts                                                │
│ 2. Save file                                                            │
│ 3. Watch logs: .\dev.bat logs api (or ./dev.sh logs api)                │
│ 4. Look for: "[watch] build completed"                                  │
│ 5. Changes are live! No restart needed                                  │
└─────────────────────────────────────────────────────────────────────────┘

❌ TROUBLESHOOTING
┌─────────────────────────────────────────────────────────────────────────┐
│ Services won't start                                                    │
│ → Check logs: .\dev.bat logs                                            │
│ → Reset: .\dev.bat reset                                                │
│                                                                         │
│ Port 3001 already in use                                                │
│ → Change PORT in .env                                                   │
│ → Or: netstat -ano | findstr :3001                                      │
│                                                                         │
│ MySQL connection error                                                  │
│ → Wait 10-20 seconds for MySQL to start                                 │
│ → Check: .\dev.bat status                                               │
│                                                                         │
│ Hot reload not working                                                  │
│ → Check you edited api/src/index.ts                                     │
│ → Check logs for "[watch]" messages                                     │
│ → Restart: .\dev.bat restart                                            │
│                                                                         │
│ Can't access services                                                   │
│ → Ensure Docker is running                                              │
│ → Check: .\dev.bat status                                               │
│ → Check ports: netstat -ano                                             │
└─────────────────────────────────────────────────────────────────────────┘

📚 DOCUMENTATION
┌─────────────────────────────────────────────────────────────────────────┐
│ First time?            → QUICKSTART.md                                  │
│ How does it work?      → ARCHITECTURE.md                                │
│ Want to test API?      → TESTING.md                                     │
│ Complete overview?     → SYSTEM_OVERVIEW.md                             │
│ Initial setup?         → README.md                                      │
│ All the details?       → This file (REFERENCE.md)                       │
└─────────────────────────────────────────────────────────────────────────┘

💡 TIPS
┌─────────────────────────────────────────────────────────────────────────┐
│ • Always keep logs open during development                              │
│ • Test with different table IDs to verify isolation                     │
│ • Use Redis CLI to see what's cached                                    │
│ • Use MySQL CLI to verify orders are saved                              │
│ • Make small changes and test after each edit                           │
│ • Read the docs - they have all the answers!                            │
│ • Have fun building! 🎉                                                 │
└─────────────────────────────────────────────────────────────────────────┘

🎯 NEXT STEPS
┌─────────────────────────────────────────────────────────────────────────┐
│ 1. Run setup: .\setup.bat                                               │
│ 2. Test health: curl http://localhost:3001/api/health                   │
│ 3. View logs: .\dev.bat logs api                                        │
│ 4. Try the web form: http://localhost:3001/api/scan/table-1             │
│ 5. Explore and modify: Edit api/src/index.ts                            │
│ 6. Build amazing things! 🚀                                             │
└─────────────────────────────────────────────────────────────────────────┘

╔════════════════════════════════════════════════════════════════════════╗
║                  You're All Set! Happy Coding! 🎉                     ║
║            Built with ❤️  for your restaurant by AI Assistant         ║
╚════════════════════════════════════════════════════════════════════════╝
