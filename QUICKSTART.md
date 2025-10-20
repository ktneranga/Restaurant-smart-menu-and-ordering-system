# Quick Start Guide - Restaurant QR MVP

## 🚀 Getting Started (5 minutes)

### Prerequisites
- ✅ Docker Desktop installed ([Download](https://www.docker.com/products/docker-desktop))
- ✅ Windows PowerShell or Terminal

### Step 1: Start the Environment

Navigate to your project folder and run:

```powershell
# Windows
.\setup.bat

# Or use development scripts later
.\dev.bat start
```

This will:
- Build Docker images for API, MySQL, and Redis
- Start all three services
- Initialize the database
- Enable hot-reload for code changes

**Wait for the message: "✨ Ready to develop!"**

### Step 2: Verify Services

```powershell
# Check all services are running
.\dev.bat status

# You should see something like:
# NAME                          COMMAND                  STATE
# restaurant_qr_api_dev         npm run dev              Up
# restaurant_qr_mysql_dev       docker-entrypoint.sh...  Up
# restaurant_qr_redis_dev       redis-server             Up
```

### Step 3: Test the API

```powershell
# Health check
curl http://localhost:3001/api/health

# Expected response:
# {"status":"OK","timestamp":"2025-10-19T10:30:00Z"}
```

### Step 4: View Logs

```powershell
# Watch API logs
.\dev.bat logs api

# You should see:
# Connected to Redis
# MySQL pool created
# Database tables initialized
# Server running on port 3001
```

---

## 📋 Workflow Examples

### Example 1: Customer Places Order

```powershell
# 1. Customer scans QR code (or click this link)
$qrUrl = "http://localhost:3001/api/scan/table-5"
Start-Process $qrUrl

# This redirects to:
# http://localhost:3000/order?token=UUID&table=table-5

# 2. Backend generates token automatically
# 3. Token is stored in MySQL and Redis
```

### Example 2: Verify Token

```powershell
# After customer scans, web app verifies token
# Replace TOKEN with actual UUID from scan

$token = "YOUR-TOKEN-HERE"
curl http://localhost:3001/api/verify-token/$token

# Expected response:
# {
#   "valid": true,
#   "sessionId": "uuid",
#   "tableId": "table-5"
# }
```

### Example 3: Submit Order Form

```powershell
# Customer submits form with order details

$body = @{
    token = "YOUR-TOKEN-HERE"
    formData = @{
        items = @(
            @{ name = "Burger"; quantity = 2; price = 10.99 },
            @{ name = "Pizza"; quantity = 1; price = 15.99 }
        )
        totalPrice = 37.97
        specialRequests = "No onions, extra cheese"
        customerName = "John Doe"
    }
} | ConvertTo-Json

curl -X POST `
  -ContentType "application/json" `
  -Body $body `
  http://localhost:3001/api/submit-form

# Expected response:
# {
#   "success": true,
#   "message": "Form submitted successfully",
#   "submissionId": "uuid"
# }
```

### Example 4: Retrieve Orders

```powershell
# Get all orders for a table
curl http://localhost:3001/api/submissions/table-5

# Expected response:
# {
#   "success": true,
#   "submissions": [
#     {
#       "id": "uuid",
#       "session_id": "uuid",
#       "table_id": "table-5",
#       "form_data": {...},
#       "submitted_at": "2025-10-19T10:30:00Z"
#     }
#   ]
# }
```

---

## 🛠️ Common Tasks

### View Database

```powershell
# Access MySQL CLI
docker exec -it restaurant_qr_mysql_dev mysql -u restaurant -ppassword restaurant_qr

# Useful queries:
# SELECT * FROM sessions;
# SELECT * FROM submissions;
# SELECT * FROM submissions WHERE table_id = 'table-5';
```

### View Redis Cache

```powershell
# Access Redis CLI
docker exec -it restaurant_qr_redis_dev redis-cli

# Useful commands:
# KEYS session:*
# KEYS table:*
# GET session:TOKEN
# FLUSHDB          # Clear all cache
```

### View Application Logs

```powershell
# View all logs
.\dev.bat logs

# View only API logs
.\dev.bat logs api

# View MySQL logs
.\dev.bat logs mysql

# View Redis logs
.\dev.bat logs redis

# Follow logs in real-time
docker-compose -f docker-compose.dev.yml logs -f
```

### Make Code Changes

1. Edit `api/src/index.ts`
2. Save the file
3. Watch the logs - you'll see:
   ```
   [watch] build completed
   Server running on port 3001
   ```
4. Changes are live! No container rebuild needed.

### Stop Services

```powershell
.\dev.bat stop

# Or stop and remove everything
.\dev.bat clean
```

### Reset Everything

```powershell
# Clean up and start fresh (deletes database data)
.\dev.bat reset

# Waits 10 seconds for services to be healthy
# Then fully initialized and ready
```

---

## 🧪 Testing with Postman/Insomnia

### Import this into your REST client:

**1. Scan QR Code**
```
GET http://localhost:3001/api/scan/table-5
```

**2. Verify Token**
```
GET http://localhost:3001/api/verify-token/{token}
```

**3. Submit Order**
```
POST http://localhost:3001/api/submit-form
Content-Type: application/json

{
  "token": "{token}",
  "formData": {
    "items": [
      {
        "name": "Burger",
        "quantity": 2,
        "price": 10.99
      }
    ],
    "totalPrice": 21.98,
    "specialRequests": "No pickles",
    "customerName": "John"
  }
}
```

**4. Get Submissions**
```
GET http://localhost:3001/api/submissions/table-5
```

**5. Health Check**
```
GET http://localhost:3001/api/health
```

---

## 📂 Project Files

```
qr-mvp/
├── api/
│   ├── Dockerfile          ← Node.js container config
│   ├── src/index.ts        ← Main API code (edit this!)
│   └── package.json        ← Dependencies
├── mysql/
│   └── Dockerfile          ← MySQL container config
├── redis/
│   └── Dockerfile          ← Redis container config
├── docker-compose.dev.yml  ← Local development setup
├── docker-compose.yml      ← Production setup
├── .env                    ← Environment variables
├── setup.bat               ← One-time setup (Windows)
├── dev.bat                 ← Daily development commands
└── README.md               ← Project documentation
```

---

## 🔧 Environment Variables (.env)

Edit `.env` to customize:

```env
# Server
NODE_ENV=development
PORT=3001

# MySQL
MYSQL_USER=restaurant
MYSQL_PASSWORD=password
MYSQL_DATABASE=restaurant_qr

# Redis
REDIS_HOST=redis
REDIS_PORT=6379

# Web App
WEB_APP_URL=http://localhost:3000
```

---

## ❌ Troubleshooting

### "Cannot connect to Docker daemon"
```powershell
# Make sure Docker Desktop is running
# Start Docker Desktop application
```

### "Port 3001 already in use"
```powershell
# Change port in .env
PORT=3002

# Or stop other service using port 3001
netstat -ano | findstr :3001
taskkill /PID <PID> /F
```

### "MySQL container keeps crashing"
```powershell
# Check logs
.\dev.bat logs mysql

# Reset database
.\dev.bat reset
```

### "Redis connection refused"
```powershell
# Check Redis is running
.\dev.bat status

# If not running, restart
.\dev.bat restart
```

### "Hot reload not working"
```powershell
# Make sure you're editing api/src/index.ts
# Check logs: .\dev.bat logs api
# Look for "[watch] build completed"
```

---

## 📚 Next Steps

1. **Create Web Frontend**
   - React app at `web/` folder
   - Display order form
   - Handle token verification
   - Show order confirmation

2. **Add Features**
   - Authentication (JWT)
   - Admin dashboard
   - Real-time order notifications (WebSocket)
   - Kitchen display system
   - Payment integration

3. **Deployment**
   - Deploy to AWS/Azure/Google Cloud
   - Set up production database
   - Configure domain and SSL
   - Set up monitoring and logging

---

## 💡 Tips

- **Keep logs open** while developing to catch errors
- **Test with different table IDs** to verify session isolation
- **Use Redis CLI** to verify caching is working
- **Check MySQL** to see orders persist across restarts
- **Make small changes** and test after each edit

---

**Questions?** Check `ARCHITECTURE.md` for detailed technical documentation.

**Happy coding! 🎉**
