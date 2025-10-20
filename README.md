# Restaurant QR Code MVP

A QR code-based table ordering system for restaurants where customers scan a QR code, receive a unique token, submit orders through a web form, and the kitchen receives real-time order updates.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Restaurant QR MVP                        │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐   │
│  │   MySQL     │    │   Redis     │    │  Node API   │   │
│  │  Database   │    │   Cache     │    │  (Express)  │   │
│  └─────────────┘    └─────────────┘    └─────────────┘   │
│        │                   │                    │          │
│        └───────────────────┴────────────────────┘          │
│                  Docker Network                            │
└─────────────────────────────────────────────────────────────┘
```

## Features

- **QR Code Generation**: Generate unique QR codes for each table
- **Token-based Sessions**: Secure token generation for form submissions
- **Real-time Session Management**: Redis caching for fast lookups
- **Persistent Storage**: MySQL for order history and session data
- **Hot Reload**: Development mode with automatic code reloading
- **Docker Networking**: Services communicate over isolated Docker network

## Prerequisites

- Docker & Docker Compose
- Node.js 20+ (for local development)
- npm or yarn

## Quick Start

### Option 1: Docker Compose (Recommended for Development)

1. **Clone/Navigate to project**
   ```bash
   cd qr-mvp
   ```

2. **Start services with hot reload**
   ```bash
   docker-compose -f docker-compose.dev.yml up --build
   ```

3. **Services will be available at:**
   - API: `http://localhost:3001`
   - MySQL: `localhost:3306`
   - Redis: `localhost:6379`

4. **Make code changes** - API will auto-reload via tsx watch mode

### Option 2: Production Mode

```bash
docker-compose up --build
```

## API Endpoints

### 1. Scan QR Code (Generate Token)
```
GET /api/scan/:tableId
```
- **Purpose**: Customer scans QR code
- **Response**: Redirects to web app with token and table ID
- **Example**: `/api/scan/table-5`

### 2. Verify Token
```
GET /api/verify-token/:token
```
- **Purpose**: Verify token is valid before showing form
- **Response**: 
```json
{
  "valid": true,
  "sessionId": "uuid",
  "tableId": "table-5"
}
```

### 3. Submit Form
```
POST /api/submit-form
Content-Type: application/json

{
  "token": "uuid",
  "formData": {
    "items": [...],
    "totalPrice": 50,
    "specialRequests": "No onions"
  }
}
```
- **Purpose**: Submit order form
- **Response**: 
```json
{
  "success": true,
  "submissionId": "uuid"
}
```

### 4. Get Submissions
```
GET /api/submissions/:tableId
```
- **Purpose**: Retrieve all submissions for a table
- **Response**: 
```json
{
  "success": true,
  "submissions": [...]
}
```

### 5. Health Check
```
GET /api/health
```

## Database Schema

### Sessions Table
```sql
CREATE TABLE sessions (
  id VARCHAR(36) PRIMARY KEY,
  table_id VARCHAR(50) NOT NULL,
  token VARCHAR(255) UNIQUE NOT NULL,
  is_expired BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Submissions Table
```sql
CREATE TABLE submissions (
  id VARCHAR(36) PRIMARY KEY,
  session_id VARCHAR(36) NOT NULL,
  table_id VARCHAR(50) NOT NULL,
  form_data JSON NOT NULL,
  submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (session_id) REFERENCES sessions(id)
);
```

## Session Flow

```
1. Customer scans QR code
   └─> /api/scan/table-5
       └─> Generate unique token
       └─> Create session in MySQL
       └─> Cache token in Redis
       └─> Redirect to web app with token

2. Web app verifies token
   └─> /api/verify-token/:token
       └─> Check Redis (fast path)
       └─> Fallback to MySQL if needed
       └─> Return session info

3. Customer submits form
   └─> /api/submit-form
       └─> Verify token is valid
       └─> Save submission to MySQL
       └─> Expire token (set is_expired = TRUE)
       └─> Remove from Redis cache

4. New QR scan on same table
   └─> /api/scan/table-5
       └─> Expire previous session
       └─> Create new session with new token
       └─> Process continues from step 1
```

## Hot Reload Development

The API automatically reloads when you make changes to `api/src/index.ts`:

```bash
# The container runs: npm run dev
# Which executes: tsx watch src/index.ts
# tsx automatically watches for file changes and restarts the process
```

**To see logs:**
```bash
docker-compose -f docker-compose.dev.yml logs -f api
```

## Stopping Services

```bash
docker-compose -f docker-compose.dev.yml down
```

To also remove volumes:
```bash
docker-compose -f docker-compose.dev.yml down -v
```

## Environment Variables

See `.env` file:

```env
NODE_ENV=development
PORT=3001
MYSQL_USER=restaurant
MYSQL_PASSWORD=password
MYSQL_DATABASE=restaurant_qr
REDIS_HOST=redis
REDIS_PORT=6379
WEB_APP_URL=http://localhost:3000
```

## Project Structure

```
qr-mvp/
├── api/
│   ├── Dockerfile          # Node.js app container
│   ├── src/
│   │   └── index.ts        # Main API server
│   └── package.json
├── mysql/
│   └── Dockerfile          # MySQL container
├── redis/
│   └── Dockerfile          # Redis container
├── docker-compose.yml      # Production composition
├── docker-compose.dev.yml  # Development with hot reload
├── .env                    # Environment variables
└── README.md
```

## Next Steps

1. Create web frontend app (React/Vue/Angular) at `web/`
2. Implement QR code generation logic
3. Build order form UI
4. Add authentication/authorization
5. Set up logging and monitoring
6. Add tests and CI/CD pipeline

## Tech Stack

- **Runtime**: Node.js 20 (Alpine)
- **Framework**: Express 5.1
- **Database**: MySQL 8.0
- **Cache**: Redis 7
- **Language**: TypeScript
- **Dev Tools**: tsx, nodemon
- **Security**: Helmet, CORS, Rate Limiting
- **Container**: Docker & Docker Compose

## Security Features

- ✅ Helmet for secure HTTP headers
- ✅ CORS protection
- ✅ Rate limiting (100 requests per 15 minutes)
- ✅ UUID for token generation
- ✅ Session expiration
- ✅ Environment variables for secrets

## Common Commands

```bash
# Start services
docker-compose -f docker-compose.dev.yml up

# View logs
docker-compose -f docker-compose.dev.yml logs -f api

# Stop services
docker-compose -f docker-compose.dev.yml down

# Rebuild images
docker-compose -f docker-compose.dev.yml up --build

# Access MySQL CLI
docker exec -it restaurant_qr_mysql_dev mysql -u restaurant -p restaurant_qr

# Access Redis CLI
docker exec -it restaurant_qr_redis_dev redis-cli
```

## Troubleshooting

### Container won't start
```bash
# Check logs
docker-compose -f docker-compose.dev.yml logs api
```

### MySQL connection refused
- Ensure MySQL container is healthy: `docker-compose -f docker-compose.dev.yml ps`
- Wait for MySQL to be ready (check healthcheck)

### Redis connection refused
- Ensure Redis container is running: `docker-compose -f docker-compose.dev.yml ps`
- Check Redis logs: `docker-compose -f docker-compose.dev.yml logs redis`

## License

ISC
