# Architecture Documentation - Restaurant QR MVP

## System Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                          Customer Flow                              │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  1. Customer scans QR code on table                                │
│     ↓                                                              │
│  2. GET /api/scan/:tableId                                        │
│     ├─ Generates UUID token                                       │
│     ├─ Creates session in MySQL                                   │
│     ├─ Caches token in Redis                                      │
│     └─ Redirects to Web App with token                            │
│     ↓                                                              │
│  3. Web App displays order form                                   │
│     ├─ Verifies token via GET /api/verify-token/:token           │
│     └─ Shows form if token is valid                               │
│     ↓                                                              │
│  4. Customer fills form and submits                               │
│     ├─ POST /api/submit-form                                      │
│     ├─ Backend validates token                                    │
│     ├─ Saves order to MySQL                                       │
│     ├─ Marks token as expired                                     │
│     └─ Removes token from Redis                                   │
│     ↓                                                              │
│  5. Same table can scan QR again for new order                    │
│     ├─ Previous session is expired                                │
│     └─ New session created with fresh token                       │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

## Technical Architecture

### Services

#### 1. **Node.js API (Express)**
- **Port**: 3001
- **Language**: TypeScript
- **Purpose**: Main business logic, session management, token handling
- **Key Features**:
  - UUID token generation
  - MySQL integration
  - Redis caching
  - Session management
  - Rate limiting
  - Security headers (Helmet)

#### 2. **MySQL Database**
- **Port**: 3306
- **Version**: 8.0
- **Purpose**: Persistent storage for sessions and orders
- **Tables**:
  - `sessions`: Manages table sessions and tokens
  - `submissions`: Stores order submissions

#### 3. **Redis Cache**
- **Port**: 6379
- **Version**: 7-Alpine
- **Purpose**: Fast token lookup and session caching
- **Keys**:
  - `session:{token}`: Token metadata (1 hour TTL)
  - `table:{tableId}`: Current active session (1 hour TTL)

### Docker Network

```
┌─────────────────────────────────────┐
│  restaurant_qr_network (bridge)    │
├─────────────────────────────────────┤
│                                     │
│  ┌──────────┐  ┌──────────┐       │
│  │  MySQL   │  │  Redis   │       │
│  │ :3306    │  │  :6379   │       │
│  └────┬─────┘  └────┬─────┘       │
│       │             │              │
│       └─────────┬───┘              │
│               │                   │
│          ┌────▼─────┐             │
│          │  Node    │             │
│          │   API    │             │
│          │ :3001    │             │
│          └──────────┘             │
│                                     │
└─────────────────────────────────────┘
```

All services communicate over `restaurant_qr_network` (isolated bridge network)

### Session Lifecycle

```
┌────────────────┐
│  QR Code Scan  │
└────────┬───────┘
         │
         ▼
┌────────────────────────────────────────┐
│ Generate unique token (UUID)           │
│ Create session in MySQL                │
│ Cache token in Redis (TTL: 3600s)      │
└────────┬───────────────────────────────┘
         │
         ▼
┌────────────────────────────────────────┐
│ Redirect to Web App with token         │
│ URL: http://localhost:3000/order       │
│      ?token=UUID&table=table-5         │
└────────┬───────────────────────────────┘
         │
         ▼
┌────────────────────────────────────────┐
│ Web App verifies token                 │
│ GET /api/verify-token/TOKEN            │
│ Returns: sessionId, tableId            │
└────────┬───────────────────────────────┘
         │
         ├─ Invalid ──────────┐
         │                    ▼
         │          ┌──────────────────┐
         │          │ Show error page  │
         │          └──────────────────┘
         │
         ▼
┌────────────────────────────────────────┐
│ Display form to customer               │
│ Customer fills in order details        │
└────────┬───────────────────────────────┘
         │
         ▼
┌────────────────────────────────────────┐
│ Customer submits form                  │
│ POST /api/submit-form                  │
│ Body: {token, formData}                │
└────────┬───────────────────────────────┘
         │
         ▼
┌────────────────────────────────────────┐
│ Backend validates token                │
│ Save order to submissions table        │
│ Update session: is_expired = TRUE      │
│ Remove token from Redis cache          │
└────────┬───────────────────────────────┘
         │
         ▼
┌────────────────────────────────────────┐
│ Return success to web app              │
│ Token is now invalid for new orders    │
└────────┬───────────────────────────────┘
         │
         ▼
┌────────────────────────────────────────┐
│ Customer scans same table QR again     │
│ Gets NEW token (previous session      │
│ automatically marked as expired)       │
└────────────────────────────────────────┘
```

## Data Models

### Sessions Table
```sql
CREATE TABLE sessions (
  id VARCHAR(36) PRIMARY KEY,           -- UUID
  table_id VARCHAR(50) NOT NULL,        -- Table identifier
  token VARCHAR(255) UNIQUE NOT NULL,   -- Unique session token
  is_expired BOOLEAN DEFAULT FALSE,     -- Token validity
  created_at TIMESTAMP,                 -- Creation time
  expires_at TIMESTAMP,                 -- Expiration time
  INDEX idx_table_id (table_id),
  INDEX idx_token (token)
);
```

### Submissions Table
```sql
CREATE TABLE submissions (
  id VARCHAR(36) PRIMARY KEY,           -- UUID
  session_id VARCHAR(36) NOT NULL,      -- Reference to session
  table_id VARCHAR(50) NOT NULL,        -- Table identifier
  form_data JSON NOT NULL,              -- Order data (JSON)
  submitted_at TIMESTAMP,               -- Submission time
  FOREIGN KEY (session_id) REFERENCES sessions(id),
  INDEX idx_session_id (session_id),
  INDEX idx_table_id (table_id)
);
```

## Hot Reload Development

### How it Works

```
Code changes in api/src/
         │
         ▼
Docker volume mount detects file change
         │
         ▼
tsx watch mode catches the change
         │
         ▼
Process automatically restarts
         │
         ▼
New code loaded and running
```

### Volume Mapping

```yaml
volumes:
  - ./api/src:/app/src              # Source code (live editing)
  - /app/node_modules               # Persist node_modules
```

The first mapping allows local edits to be reflected in the container.
The second mapping prevents conflicts between host and container node_modules.

### Command

```bash
# In API container
CMD ["npm", "run", "dev"]

# Runs in package.json
"dev": "tsx watch src/index.ts"

# tsx automatically watches for file changes and restarts
```

## Performance Considerations

### Redis Caching Strategy

```
Request for token lookup
         │
         ├─ Check Redis first (< 1ms)
         │  │
         │  ├─ HIT: Return immediately
         │  │
         │  └─ MISS: Query MySQL
         │      │
         │      └─ Cache result in Redis
         │      └─ Return result
         │
         └─ Result sent to client
```

**Benefits:**
- Fast token verification (Redis)
- Persistent session storage (MySQL)
- Redundancy (if Redis fails, fall back to MySQL)

### Database Indexes

```
Sessions table:
  - idx_table_id: Fast lookup by table
  - idx_token: Fast token validation

Submissions table:
  - idx_session_id: Fast order retrieval by session
  - idx_table_id: Fast order retrieval by table
```

## Security Features

### Rate Limiting
```
Window: 15 minutes
Limit: 100 requests per IP
Applied to: All routes
```

### Token Management
```
- UUID v4 for cryptographic randomness
- TTL: 3600 seconds (1 hour) in Redis
- Expires after first successful submission
- Can only be used once
```

### Headers Security
```
- Helmet for HTTP security headers
- CORS: Configurable cross-origin access
- Content Security Policy
- X-Frame-Options
- X-Content-Type-Options
```

## Environment Variables

```bash
# Node Environment
NODE_ENV=development

# MySQL
MYSQL_HOST=mysql
MYSQL_PORT=3306
MYSQL_USER=restaurant
MYSQL_PASSWORD=password
MYSQL_DATABASE=restaurant_qr

# Redis
REDIS_HOST=redis
REDIS_PORT=6379

# App Configuration
PORT=3001
WEB_APP_URL=http://localhost:3000
```

## API Response Formats

### Success Response
```json
{
  "success": true,
  "data": {...},
  "message": "Operation completed"
}
```

### Error Response
```json
{
  "error": "Error message",
  "message": "Detailed message (development only)"
}
```

### Health Check
```json
{
  "status": "OK",
  "timestamp": "2025-10-19T10:30:00Z"
}
```

## Future Enhancements

1. **Frontend Web App**
   - React/Vue/Angular based order form
   - Real-time order tracking
   - Payment integration

2. **Authentication**
   - JWT tokens for admin endpoints
   - Role-based access control
   - Kitchen staff dashboard

3. **Real-time Updates**
   - WebSocket for order notifications
   - Real-time order status
   - Push notifications

4. **Database**
   - Menu items management
   - Order pricing
   - Kitchen workflow tracking

5. **Monitoring**
   - Application logging
   - Performance monitoring
   - Error tracking (Sentry)

6. **Testing**
   - Unit tests (Jest)
   - Integration tests
   - E2E tests

## Deployment

### Docker Compose Production
```bash
docker-compose up --build
```

### Kubernetes
Ready for K8s deployment with proper networking and volumes.

### Cloud Platforms
- **AWS ECS/Fargate**
- **Azure Container Instances**
- **Google Cloud Run**
- **DigitalOcean App Platform**

---

**Created by**: Teran Neranga  
**Last Updated**: October 2025
