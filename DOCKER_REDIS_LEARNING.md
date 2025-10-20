# 🐳 Docker & Redis Learning Guide

Complete educational guide to understand Docker and Redis concepts while building your project.

---

## Table of Contents

1. [Docker Fundamentals](#docker-fundamentals)
2. [Redis Fundamentals](#redis-fundamentals)
3. [Your Project's Docker Architecture](#your-projects-docker-architecture)
4. [Docker Compose Explained](#docker-compose-explained)
5. [Redis in Your Project](#redis-in-your-project)
6. [Hands-on Exercises](#hands-on-exercises)
7. [Best Practices](#best-practices)

---

## Docker Fundamentals

### What is Docker?

Docker is a **containerization platform** that packages your application with all its dependencies in an isolated environment.

**Think of it like this:**
```
Traditional Shipping:
┌──────────────────────────────────────────────┐
│ You need to ship different items:            │
├──────────────────────────────────────────────┤
│ - Shoes (fragile)                            │
│ - Books (heavy)                              │
│ - Electronics (very fragile)                 │
└──────────────────────────────────────────────┘
Problem: Items can damage each other

Docker Shipping (Containers):
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│  Shoes Box   │  │  Books Box   │  │  Electronics │
│  ├─Shoes     │  │  ├─Books     │  │  Box         │
│  ├─Padding   │  │  ├─Padding   │  │  ├─Device    │
│  └─Label     │  │  └─Label     │  │  ├─Bubble    │
└──────────────┘  └──────────────┘  └──────────────┘
Solution: Everything isolated and safe
```

### Key Docker Concepts

#### 1. **Image**
A blueprint/template for containers. It's immutable (doesn't change).

```
Think: Like a recipe or blueprint

Docker Image Contents:
├─ Base OS (Alpine Linux, Ubuntu, etc.)
├─ Application code
├─ Dependencies
├─ Environment variables
└─ Instructions (what to run)

Your Project Images:
├─ MySQL Image (mysql:8.0)
├─ Redis Image (redis:7-alpine)
└─ API Image (node:20-alpine + your code)
```

#### 2. **Container**
A running instance of an image. It's mutable (can change at runtime).

```
Think: Like an actual running application

Image → Container
Recipe → Cooked meal
Blueprint → Built house
Class → Object instance

Your Project Containers:
├─ restaurant_qr_mysql (from MySQL image)
├─ restaurant_qr_redis (from Redis image)
└─ restaurant_qr_api (from Node image + your code)
```

#### 3. **Dockerfile**
Instructions to build an image.

```
Example Dockerfile for API:
FROM node:20-alpine         ← Start with Node image
WORKDIR /app               ← Create working directory
COPY package*.json ./      ← Copy package files
RUN npm ci                 ← Install dependencies
COPY src ./src            ← Copy source code
EXPOSE 3001               ← Expose port
CMD ["npm", "run", "dev"] ← Command to run
```

#### 4. **Docker Compose**
Tool to run multiple containers together.

```
Why you need Docker Compose:

Without it (Manual):
$ docker run mysql:8.0 ...  (long command)
$ docker run redis:7-alpine ... (long command)
$ docker run node:20 ...    (long command)
$ docker network create ... (setup networking)
Problem: Tedious, error-prone

With Docker Compose (Declarative):
docker-compose up
Problem: Solved! Uses docker-compose.yml
```

### Docker Architecture

```
Your Computer
├─ Docker Engine (runs everywhere)
│  ├─ Container Runtime (runs containers)
│  │  ├─ Container 1 (MySQL)
│  │  ├─ Container 2 (Redis)
│  │  └─ Container 3 (API)
│  │
│  └─ Networking
│     ├─ Container Network
│     ├─ Port Mapping
│     └─ Volumes (shared storage)
│
└─ Registry (Docker Hub)
   ├─ mysql:8.0
   ├─ redis:7-alpine
   └─ node:20-alpine
```

---

## Redis Fundamentals

### What is Redis?

Redis is an **in-memory data store** used for caching, sessions, and real-time features.

**Think of it like this:**
```
Normal Database:
┌──────────────────────────────┐
│ Hard Disk Storage            │
├──────────────────────────────┤
│ Query: "Get user ID 123"     │
│ ↓ (Slow: 10-100ms)           │
│ Read from disk, parse, return│
│ Result: User data            │
└──────────────────────────────┘

Redis (In-Memory):
┌──────────────────────────────┐
│ RAM (Computer Memory)        │
├──────────────────────────────┤
│ Query: "Get session:abc123"  │
│ ↓ (Fast: <1ms)               │
│ Look in memory, return       │
│ Result: Session data         │
└──────────────────────────────┘
```

### Key Redis Concepts

#### 1. **Data Types**

```
Redis has different data types:

STRING (Text/Number)
KEY: "user:123:name"
VALUE: "Alice"
├─ Used for: Simple values, cache
└─ Example: Session tokens, prices

HASH (Dictionary/Object)
KEY: "user:123"
VALUE: {name: "Alice", email: "alice@example.com"}
├─ Used for: Objects, user profiles
└─ Example: Session data, user info

LIST (Array/Queue)
KEY: "orders"
VALUE: [order1, order2, order3]
├─ Used for: Queues, timelines
└─ Example: Order queue, notifications

SET (Unique values)
KEY: "active_tables"
VALUE: {table-1, table-5, table-10}
├─ Used for: Unique collections
└─ Example: Active sessions, user IDs

SORTED SET (Ranked list)
KEY: "top_orders"
VALUE: {(1, order_id_1), (2, order_id_2)}
├─ Used for: Leaderboards, priorities
└─ Example: Most popular items

Your Project Uses: STRING and HASH
```

#### 2. **TTL (Time To Live)**

Every key in Redis can expire automatically.

```
When you set a key with TTL:
┌─────────────────────────────────────┐
│ SET key "value" EX 3600             │
│ (set key with 3600 second timeout)  │
└─────────────────────────────────────┘

Timeline:
Now (0s)    │ 30min (1800s) │ 1hour (3600s)
   ✓ Key exists                 ✓ Key exists
                                   │ (auto-expired)
                                   ✗ Key gone

Your Project:
Session tokens expire after 1 hour
SETEX session:abc123 3600 data
```

#### 3. **Key Design**

Redis keys should follow naming patterns:

```
Good Key Design:
user:123:profile          ← Clear what it is
session:abc-uuid-xyz      ← Session data
cache:orders:table-5      ← Cache for orders
temp:verification:email   ← Temporary data

Bad Key Design:
data1, data2, data3       ← Unclear
u123, s456, c789          ← Cryptic

Your Project Keys:
session:{token}           ← Token to session data
table:{tableId}          ← Table to current session
```

#### 4. **Redis Commands**

```
Common Redis Commands:

SET key value              ← Store value
GET key                    ← Retrieve value
SETEX key seconds value   ← Store with expiry
KEYS pattern              ← Find keys by pattern
DEL key                   ← Delete key
TTL key                   ← Check time to live
FLUSHDB                   ← Clear all keys
EXISTS key                ← Check if exists

Your Project Uses:
SETEX session:token 3600 JSON ← Store with 1-hour TTL
GET session:token              ← Retrieve session
KEYS session:*                 ← Find all sessions
DEL session:token              ← Remove session
```

### Redis vs MySQL

```
                Redis          MySQL
─────────────────────────────────────────
Speed          <1ms           10-50ms
Storage        RAM            Disk
Persistence    Optional       Yes
Use Case       Cache          Database
Data Types     Limited        Relational
Query Power    Low            High
Cost           Lower          Higher

Your Project:
Redis:  Fast lookups for tokens
MySQL:  Persistent storage for history
```

---

## Your Project's Docker Architecture

### Visual Architecture

```
Your Computer
│
├─ Docker Engine
│  │
│  ├─ restaurant_qr_network (Bridge Network)
│  │  │
│  │  ├─ Container 1: MySQL
│  │  │  ├─ Image: mysql:8.0
│  │  │  ├─ Port: 3306 (external)
│  │  │  └─ Volume: mysql_data (persistent storage)
│  │  │
│  │  ├─ Container 2: Redis
│  │  │  ├─ Image: redis:7-alpine
│  │  │  ├─ Port: 6379 (external)
│  │  │  └─ Volume: redis_data (persistent storage)
│  │  │
│  │  └─ Container 3: API (Node.js)
│  │     ├─ Image: node:20-alpine + your code
│  │     ├─ Port: 3001 (external)
│  │     ├─ Volume: ./api/src → /app/src (live editing)
│  │     └─ Depends on: MySQL + Redis
│  │
│  └─ Named Volumes (Data Persistence)
│     ├─ mysql_data: MySQL data survives restart
│     └─ redis_data: Redis data survives restart
│
└─ Your Host Machine
   ├─ Port 3306 → MySQL container
   ├─ Port 6379 → Redis container
   └─ Port 3001 → API container
```

### How Services Communicate

```
Scenario: API needs to query database

Outside Container:
localhost:3306 → MySQL

Inside Container Network:
"mysql" → MySQL container (service name as hostname)

How it works:
1. API container connects to "mysql:3306"
2. Docker DNS resolves "mysql" to MySQL container's IP
3. Connection established on private network
4. No need for IP addresses!

Your docker-compose.yml:
services:
  mysql:
    container_name: restaurant_qr_mysql
    networks:
      - restaurant_qr_network

  api:
    environment:
      MYSQL_HOST: mysql  ← Uses service name!
    networks:
      - restaurant_qr_network
```

---

## Docker Compose Explained

### Your docker-compose.yml Breakdown

```yaml
version: '3.8'
# Version number - compatibility with Docker Compose features

services:
  # Define all services (containers) to run together
  
  mysql:
    # Service name - used as hostname in container network
    
    build:
      context: ./mysql          # Where to find Dockerfile
      dockerfile: Dockerfile    # Which Dockerfile to use
    # This builds image from ./mysql/Dockerfile
    
    container_name: restaurant_qr_mysql
    # Give container a specific name (useful for commands)
    
    environment:
      # Environment variables inside the container
      MYSQL_ROOT_PASSWORD: ${MYSQL_ROOT_PASSWORD:-password}
      # ${VAR} reads from .env file
      # :-default uses default if VAR not set
      
      MYSQL_DATABASE: ${MYSQL_DATABASE:-restaurant_qr}
      MYSQL_USER: ${MYSQL_USER:-restaurant}
      MYSQL_PASSWORD: ${MYSQL_PASSWORD:-password}
    
    ports:
      - "${MYSQL_PORT:-3306}:3306"
      # HOST_PORT:CONTAINER_PORT
      # Left side: accessible on your computer
      # Right side: port inside container
    
    volumes:
      - mysql_data:/var/lib/mysql
      # Named volume for persistent data
      # mysql_data: volume name (defined at bottom)
      # /var/lib/mysql: path in container
      
      # When you restart: data persists!
    
    networks:
      - restaurant_qr_network
      # Connect to this network (defined at bottom)
    
    healthcheck:
      # Container health status
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost"]
      # Command to check if healthy
      timeout: 20s        # How long to wait for response
      retries: 10         # Try 10 times
      interval: 10s       # Try every 10 seconds
      
      # Docker waits for this before starting API
  
  redis:
    build:
      context: ./redis
      dockerfile: Dockerfile
    container_name: restaurant_qr_redis
    
    ports:
      - "${REDIS_PORT:-6379}:6379"
    
    volumes:
      - redis_data:/data
      # Redis stores data in /data directory
    
    networks:
      - restaurant_qr_network
    
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      timeout: 10s
      retries: 5
      interval: 5s
  
  api:
    build:
      context: ./api
      dockerfile: Dockerfile
    container_name: restaurant_qr_api
    
    environment:
      NODE_ENV: ${NODE_ENV:-development}
      PORT: 3001
      MYSQL_HOST: mysql
      # Use service name, not localhost!
      # Docker network resolves "mysql" to MySQL container
      MYSQL_PORT: 3306
      MYSQL_USER: ${MYSQL_USER:-restaurant}
      MYSQL_PASSWORD: ${MYSQL_PASSWORD:-password}
      MYSQL_DATABASE: ${MYSQL_DATABASE:-restaurant_qr}
      REDIS_HOST: redis
      # Again, use service name
      REDIS_PORT: 6379
      WEB_APP_URL: ${WEB_APP_URL:-http://localhost:3000}
    
    ports:
      - "${API_PORT:-3001}:3001"
    
    volumes:
      - ./api/src:/app/src
      # Bind mount for live editing!
      # Changes to ./api/src appear in container instantly
      
      - ./api/node_modules:/app/node_modules
      # Prevent host node_modules from interfering
      # Container has its own node_modules
    
    networks:
      - restaurant_qr_network
    
    depends_on:
      mysql:
        condition: service_healthy
      redis:
        condition: service_healthy
      # Wait for these services to be healthy
      # Before starting API
    
    restart: unless-stopped
    # Auto-restart if container crashes
    # Except when manually stopped

volumes:
  # Define named volumes
  mysql_data:
  # This creates a volume named "mysql_data"
  # Persists MySQL data on your computer
  
  redis_data:
  # This creates a volume named "redis_data"
  # Persists Redis data on your computer

networks:
  # Define custom network
  restaurant_qr_network:
    driver: bridge
    # Bridge network: services can communicate by name
    # Default Docker network for multi-container setups
```

### Command Explanations

```bash
# Build images (if not already built)
docker-compose build
# Reads Dockerfile from each service
# Creates images

# Start services (creates containers)
docker-compose up
# Creates and starts all containers
# Connects to network
# Mounts volumes
# Sets environment variables

# Start services in background
docker-compose up -d
# -d = detached mode

# View logs
docker-compose logs
# See all container output

# View specific service logs
docker-compose logs -f api
# -f = follow (stream logs live)

# Stop services
docker-compose stop
# Stops containers but keeps them

# Remove services
docker-compose down
# Stops and removes containers
# Keeps volumes by default

# Remove everything including volumes
docker-compose down -v
# -v = remove volumes too

# Remove volumes specifically
docker-compose down -v
# Use when you need fresh database
```

---

## Redis in Your Project

### How Your API Uses Redis

```typescript
// From your api/src/index.ts

// 1. Connect to Redis
const redisClient = new redis({
  host: process.env.REDIS_HOST || 'redis',
  // Uses service name 'redis' in Docker
  port: Number(process.env.REDIS_PORT) || 6379,
  retryStrategy: (times) => Math.min(times * 50, 2000),
  // Retry with backoff: 50ms, 100ms, 150ms... max 2000ms
});

// 2. Cache a token when QR is scanned
await redisClient.setex(
  `session:${token}`,  // Key name
  3600,                // TTL in seconds (1 hour)
  JSON.stringify({...}) // Value
);

// 3. Retrieve token from cache
const cachedSession = await redisClient.get(`session:${token}`);
// Returns value or null if expired/missing

// 4. Delete token when order submitted
await redisClient.del(`session:${token}`);
```

### Redis Flow in Your Application

```
Customer scans QR
│
├─ Backend generates token
│  └─ Stores in Redis with SETEX
│     Key: session:uuid
│     Value: {sessionId, tableId}
│     TTL: 3600 seconds (1 hour)
│
├─ Web app verifies token
│  └─ Redis returns data <1ms
│
├─ Customer submits order
│  └─ Redis lookup to verify token
│
├─ Order saved
│  └─ DEL removes token from Redis
│
└─ Same table scans again
   └─ No key in Redis, creates new session
```

### Redis CLI Exploration

```bash
# Access Redis inside container
docker exec -it restaurant_qr_redis_dev redis-cli

# Commands you can run:
KEYS session:*
# Shows: All session keys
# Example output: session:abc-123, session:def-456

GET session:abc-123
# Shows: The session data (JSON string)

TTL session:abc-123
# Shows: 3595 (seconds remaining)
# -1: Key exists, no expiry
# -2: Key doesn't exist

SETEX test 10 "hello"
# Sets key that expires in 10 seconds

GET test
# Returns "hello"
# Wait 11 seconds
GET test
# Returns (nil) - expired!

FLUSHDB
# Deletes ALL keys (caution!)

INFO
# Shows Redis statistics
```

---

## Hands-on Exercises

### Exercise 1: Understanding Container Isolation

```bash
# Open 3 terminals in your project folder

# Terminal 1: Start services
docker-compose -f docker-compose.dev.yml up

# Terminal 2: Access MySQL container
docker exec -it restaurant_qr_mysql_dev mysql -u restaurant -ppassword restaurant_qr

# Inside MySQL:
SELECT * FROM sessions;
# Should be empty

# Terminal 3: Access Redis container
docker exec -it restaurant_qr_redis_dev redis-cli

# Inside Redis:
KEYS *
# Should be empty

# Now trigger API:
curl http://localhost:3001/api/scan/table-5

# Back in Terminal 2 (MySQL):
SELECT * FROM sessions;
# Should see new session!

# Back in Terminal 3 (Redis):
KEYS session:*
# Should see session:abc-123-etc

# Lesson: Containers share data through Docker network
```

### Exercise 2: Understanding Volumes

```bash
# Add data to Redis
docker exec -it restaurant_qr_redis_dev redis-cli
SET key1 "value1"
SET key2 "value2"
SAVE  # Force save to disk

# Stop services
docker-compose -f docker-compose.dev.yml stop

# Start again
docker-compose -f docker-compose.dev.yml up -d

# Check Redis
docker exec -it restaurant_qr_redis_dev redis-cli
KEYS *
# Should still see key1, key2!

# Lesson: Volume persists data across restarts
```

### Exercise 3: Understanding Networking

```bash
# From inside API container, ping Redis
docker exec -it restaurant_qr_api_dev ping redis
# Works! (Redis is the service name)

# Try to ping by localhost (fails)
docker exec -it restaurant_qr_api_dev ping localhost
# Only gets the container itself

# From your computer, try:
ping mysql
# Doesn't work (no Docker network on host)

# But:
telnet localhost 3306
# Works! (port mapping)

# Lesson: 
# - Inside Docker network: use service names
# - Outside Docker network: use localhost:port
```

### Exercise 4: Hot Reload Practice

```bash
# Terminal 1: Watch logs
docker-compose -f docker-compose.dev.yml logs -f api

# Terminal 2: Edit code
# Open api/src/index.ts
# Find the line: console.log(`Server running on port ${PORT}`);
# Change it to: console.log(`🚀 Server running on port ${PORT}!`);
# Save file

# Terminal 1: Watch for
# [watch] build completed
# 🚀 Server running on port 3001!

# Lesson: Code changes auto-reload without rebuilding image
```

### Exercise 5: Environment Variables

```bash
# Edit .env file:
PORT=3002

# Restart:
docker-compose -f docker-compose.dev.yml restart api

# Check:
curl http://localhost:3002/api/health
# Works!

curl http://localhost:3001/api/health
# Doesn't work (old port)

# Change back to 3001

# Lesson: .env controls configuration without code changes
```

---

## Best Practices

### Docker Best Practices

#### 1. **Use Specific Versions**
```yaml
# ❌ Bad - unpredictable
FROM node:latest
FROM mysql:latest

# ✅ Good - reproducible
FROM node:20-alpine
FROM mysql:8.0
```

#### 2. **Use .dockerignore**
```
# Prevents large files from being copied
node_modules/
.git/
.env
```

#### 3. **Layer Caching**
```dockerfile
# ❌ Bad - rebuilds deps when code changes
COPY . .
RUN npm ci
RUN npm build

# ✅ Good - rebuilds only when package.json changes
COPY package*.json .
RUN npm ci
COPY . .
RUN npm build
```

#### 4. **Use Alpine Images**
```dockerfile
# ❌ 1.2GB
FROM node:20

# ✅ 150MB
FROM node:20-alpine
# Perfect for containers!
```

#### 5. **Health Checks**
```yaml
healthcheck:
  test: ["CMD", "curl", "-f", "http://localhost:3001/api/health"]
  interval: 10s
  timeout: 5s
  retries: 3
  start_period: 40s
```

### Redis Best Practices

#### 1. **Use Meaningful Key Names**
```
✅ Good
user:123:profile
session:abc-def
cache:orders:2025-10-19

❌ Bad
u1, s1, c1
data, temp, cache
```

#### 2. **Set TTL for Cache**
```typescript
// ✅ Good - auto-expires
await redis.setex(`session:${token}`, 3600, data);

// ❌ Bad - never expires
await redis.set(`session:${token}`, data);
```

#### 3. **Handle Missing Data**
```typescript
// ✅ Good - check for null
const data = await redis.get(`session:${token}`);
if (!data) {
  // Fall back to database or create new
}

// ❌ Bad - assumes data exists
const data = await redis.get(`session:${token}`);
// Could be null!
```

#### 4. **Use Namespace Prefixes**
```
Good practice:
session:abc123          ← What it is
temp:verification:123   ← Type and purpose
cache:queries:count     ← Category and function

Allows easy management:
KEYS session:*          ← Get all sessions
KEYS cache:*            ← Get all cache
DEL session:*           ← Clear all sessions
```

#### 5. **Monitor Memory**
```bash
# Check Redis memory usage
docker exec -it restaurant_qr_redis_dev redis-cli INFO memory

# Should see:
# used_memory: bytes used
# maxmemory: limit (optional)
# memory_percent: % of max

# Set max memory (optional)
REDIS_ARGS: "--maxmemory 256mb --maxmemory-policy allkeys-lru"
```

### Docker Compose Best Practices

#### 1. **Use Named Volumes**
```yaml
✅ Good
volumes:
  mysql_data:
  redis_data:

❌ Bad
volumes:
  /var/lib/mysql  ← Anonymous volume
```

#### 2. **Set Resource Limits**
```yaml
api:
  deploy:
    resources:
      limits:
        cpus: '0.5'
        memory: 512M
      reservations:
        cpus: '0.25'
        memory: 256M
```

#### 3. **Logging Configuration**
```yaml
api:
  logging:
    driver: "json-file"
    options:
      max-size: "10m"
      max-file: "3"
```

#### 4. **Use .env for Secrets**
```
.env (don't commit):
MYSQL_PASSWORD=super_secret_password
REDIS_PASSWORD=another_secret

docker-compose.yml:
environment:
  MYSQL_PASSWORD: ${MYSQL_PASSWORD}
```

---

## Key Takeaways

### Docker
- ✅ **Image**: Blueprint (immutable)
- ✅ **Container**: Running instance (mutable)
- ✅ **Dockerfile**: Instructions to build image
- ✅ **Docker Compose**: Orchestrate multiple containers
- ✅ **Volume**: Persistent storage
- ✅ **Network**: Container communication
- ✅ **Port Mapping**: Access from host machine

### Redis
- ✅ **In-Memory**: Very fast (<1ms)
- ✅ **TTL**: Keys auto-expire
- ✅ **Data Types**: String, Hash, List, Set, Sorted Set
- ✅ **Use Cases**: Cache, Sessions, Real-time data
- ✅ **Commands**: SET, GET, SETEX, DEL, KEYS
- ✅ **Key Design**: service:id:field (clear naming)
- ✅ **Persistence**: Optional, can survive restarts

### Your Project
- ✅ **API**: Node.js in Docker container
- ✅ **Database**: MySQL in separate container
- ✅ **Cache**: Redis in separate container
- ✅ **Network**: All communicate on private network
- ✅ **Volumes**: Data persists across restarts
- ✅ **Hot Reload**: Code changes auto-restart API

---

## Next Steps

1. **Run your project**: `docker-compose -f docker-compose.dev.yml up`
2. **Explore containers**: `docker ps`
3. **Access services**: `docker exec -it <container_name> bash`
4. **Read logs**: `docker-compose logs -f`
5. **Modify code**: Edit `api/src/index.ts`
6. **Watch hot reload**: `docker-compose logs -f api`
7. **Experiment**: Try Redis commands
8. **Learn more**: Read Docker and Redis documentation

---

**Happy learning! 🐳 + 🔴 = 🚀**
