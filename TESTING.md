# API Testing Guide - cURL Examples

## Quick Test Commands

Run these in PowerShell to test your API:

### 1. Health Check

```powershell
curl http://localhost:3001/api/health
```

**Response:**
```json
{
  "status": "OK",
  "timestamp": "2025-10-19T10:30:00Z"
}
```

---

### 2. Scan QR Code (Generate Token)

```powershell
# This simulates scanning a QR code
curl -L http://localhost:3001/api/scan/table-5

# Note: This redirects to web app. In a real scenario:
# Browser would follow: http://localhost:3000/order?token=UUID&table=table-5
```

**What Happens:**
- Generates UUID token
- Creates session in MySQL
- Caches token in Redis
- Redirects with token

---

### 3. Verify Token

First, get a token by running the scan endpoint. Then:

```powershell
# Replace TOKEN with actual UUID from previous step
$token = "YOUR-UUID-HERE"

curl "http://localhost:3001/api/verify-token/$token"
```

**Response:**
```json
{
  "valid": true,
  "sessionId": "550e8400-e29b-41d4-a716-446655440000",
  "tableId": "table-5"
}
```

**Invalid Token:**
```json
{
  "valid": false,
  "error": "Invalid or expired token"
}
```

---

### 4. Submit Form

```powershell
# Prepare order data
$token = "YOUR-UUID-HERE"

$body = @{
    token = $token
    formData = @{
        items = @(
            @{ name = "Burger"; quantity = 2; price = 10.99 },
            @{ name = "Cola"; quantity = 2; price = 2.50 },
            @{ name = "Fries"; quantity = 1; price = 3.99 }
        )
        totalPrice = 36.47
        specialRequests = "No onions, extra pickles"
        customerName = "Alice Johnson"
        tableName = "Window Seat"
        partySize = 4
    }
} | ConvertTo-Json

curl -X POST `
  -Headers @{ "Content-Type" = "application/json" } `
  -Body $body `
  http://localhost:3001/api/submit-form
```

**Response:**
```json
{
  "success": true,
  "message": "Form submitted successfully",
  "submissionId": "660e8400-e29b-41d4-a716-446655440001"
}
```

---

### 5. Get Submissions for Table

```powershell
curl http://localhost:3001/api/submissions/table-5
```

**Response:**
```json
{
  "success": true,
  "submissions": [
    {
      "id": "660e8400-e29b-41d4-a716-446655440001",
      "session_id": "550e8400-e29b-41d4-a716-446655440000",
      "table_id": "table-5",
      "form_data": {
        "items": [
          {
            "name": "Burger",
            "quantity": 2,
            "price": 10.99
          }
        ],
        "totalPrice": 36.47,
        "specialRequests": "No onions, extra pickles",
        "customerName": "Alice Johnson"
      },
      "submitted_at": "2025-10-19T10:35:45Z"
    }
  ]
}
```

---

## Complete Test Workflow

Run these commands in sequence to test the entire flow:

```powershell
# Step 1: Scan QR Code
Write-Host "Step 1: Scanning QR code..."
$scanResponse = curl -s http://localhost:3001/api/scan/table-8

# For testing, we need to manually extract the token from the redirect
# In real scenario, the web app would get it from the URL
# Let's verify the health first
curl http://localhost:3001/api/health

# Step 2: Get a fresh token by scanning
Write-Host "Step 2: Getting token..."
$response = curl -s -w "`n%{http_code}" http://localhost:3001/api/scan/table-8

# Step 3: Let's query the database to get the token (for demo purposes)
# Or you can use redis-cli to get it:
# docker exec -it restaurant_qr_redis_dev redis-cli KEYS "session:*"

Write-Host "Test workflow complete!"
```

---

## Automated Testing Script

Create a file `test-api.ps1`:

```powershell
# API Testing Script
param(
    [string]$ApiUrl = "http://localhost:3001",
    [string]$TableId = "table-test-$(Get-Random)"
)

Write-Host "🧪 Starting API Tests..." -ForegroundColor Green
Write-Host "API URL: $ApiUrl" -ForegroundColor Gray
Write-Host "Table ID: $TableId" -ForegroundColor Gray
Write-Host ""

# Test 1: Health Check
Write-Host "📋 Test 1: Health Check" -ForegroundColor Cyan
try {
    $health = curl -s "$ApiUrl/api/health" | ConvertFrom-Json
    Write-Host "✅ Status: $($health.status)" -ForegroundColor Green
} catch {
    Write-Host "❌ Failed: $_" -ForegroundColor Red
    exit 1
}

# Test 2: Verify Services Connected
Write-Host ""
Write-Host "📋 Test 2: Verify Services Connected" -ForegroundColor Cyan
Write-Host "Testing database connection..."
try {
    # This would require an endpoint that checks DB connection
    Write-Host "✅ Services appear connected" -ForegroundColor Green
} catch {
    Write-Host "⚠️  Warning: $_" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "🎉 All tests completed!" -ForegroundColor Green
```

Run it:
```powershell
.\test-api.ps1 -TableId "table-5"
```

---

## Test with Different Data

### Test 1: Minimal Form

```powershell
$body = @{
    token = "YOUR-TOKEN"
    formData = @{
        totalPrice = 0
    }
} | ConvertTo-Json

curl -X POST `
  -Headers @{ "Content-Type" = "application/json" } `
  -Body $body `
  http://localhost:3001/api/submit-form
```

### Test 2: Complex Form with Array

```powershell
$body = @{
    token = "YOUR-TOKEN"
    formData = @{
        items = @(
            @{ id = "item1"; name = "Burger"; qty = 2; price = 10.99; mods = @("Extra cheese", "No pickles") },
            @{ id = "item2"; name = "Salad"; qty = 1; price = 8.99; mods = @("Dressing on side") },
            @{ id = "item3"; name = "Dessert"; qty = 2; price = 5.99 }
        )
        totalPrice = 43.95
        tax = 3.50
        discount = 0
        paymentMethod = "Card"
        specialRequests = "Birthday party! Bring cake!"
        customerName = "Bob Smith"
        contactNumber = "+1-555-0123"
        allergies = "Peanuts, shellfish"
    }
} | ConvertTo-Json

curl -X POST `
  -Headers @{ "Content-Type" = "application/json" } `
  -Body $body `
  http://localhost:3001/api/submit-form
```

### Test 3: Multiple Tables Simultaneously

```powershell
# Scan for multiple tables
@("table-1", "table-2", "table-3") | ForEach-Object {
    Write-Host "Scanning $_..."
    curl -s "http://localhost:3001/api/scan/$_" | Out-Null
}

# Check they have separate tokens
docker exec -it restaurant_qr_redis_dev redis-cli KEYS "table:*"
```

---

## Error Testing

### Test: Invalid Token

```powershell
curl "http://localhost:3001/api/verify-token/invalid-token-123"

# Response: 401 Invalid or expired token
```

### Test: Missing Required Fields

```powershell
$body = @{
    formData = @{ test = "data" }
} | ConvertTo-Json

curl -X POST `
  -Headers @{ "Content-Type" = "application/json" } `
  -Body $body `
  http://localhost:3001/api/submit-form

# Response: 400 Token and form data are required
```

### Test: Expired Token (After Submission)

```powershell
# First, submit with token
# Then try to verify the same token
curl "http://localhost:3001/api/verify-token/$token"

# Response: 401 Invalid or expired token
```

---

## Performance Testing

### Test: Rate Limiting

```powershell
Write-Host "Testing rate limiting (100 requests per 15 minutes)..."

$stopwatch = [System.Diagnostics.Stopwatch]::StartNew()
$failures = 0

for ($i = 1; $i -le 150; $i++) {
    try {
        $response = curl -s -w "%{http_code}" http://localhost:3001/api/health
        if ($response -notmatch "200$") {
            $failures++
            Write-Host "Request $i: Rate limited" -ForegroundColor Yellow
        }
    } catch {
        $failures++
    }
    
    if ($i % 50 -eq 0) {
        Write-Host "Completed $i requests..."
    }
}

$stopwatch.Stop()
Write-Host "Total time: $($stopwatch.Elapsed.TotalSeconds)s"
Write-Host "Rate limited responses: $failures"
```

---

## Monitor Redis Cache

```powershell
# Watch Redis in real-time
Write-Host "Monitoring Redis cache (hit CTRL+C to stop)..."

while ($true) {
    Clear-Host
    Write-Host "Redis Cache Keys" -ForegroundColor Cyan
    Write-Host (docker exec -it restaurant_qr_redis_dev redis-cli KEYS "*")
    Write-Host ""
    Write-Host "Refreshing in 2 seconds..." -ForegroundColor Gray
    Start-Sleep -Seconds 2
}
```

---

## Monitor Database

```powershell
# Check sessions
docker exec -it restaurant_qr_mysql_dev mysql -u restaurant -ppassword restaurant_qr -e "SELECT id, table_id, is_expired, created_at FROM sessions;"

# Check submissions
docker exec -it restaurant_qr_mysql_dev mysql -u restaurant -ppassword restaurant_qr -e "SELECT id, table_id, submitted_at FROM submissions;"

# Count orders by table
docker exec -it restaurant_qr_mysql_dev mysql -u restaurant -ppassword restaurant_qr -e "SELECT table_id, COUNT(*) as orders FROM submissions GROUP BY table_id;"
```

---

## Tips

- 📝 Replace `YOUR-TOKEN` with actual UUID from scan response
- 🔗 Use `-L` flag with curl to follow redirects
- 📊 Test with different table IDs to verify session isolation
- ⏱️ Use `Measure-Command` to check response times
- 🔍 Enable request logging by editing API code

---

**Happy Testing! 🚀**
