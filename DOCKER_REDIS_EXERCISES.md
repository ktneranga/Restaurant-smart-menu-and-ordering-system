# 🎓 Docker & Redis Hands-On Exercises

Complete step-by-step exercises to learn Docker and Redis while working on your project.

---

## Exercise 1: Understanding Docker Containers

### Objective: See how containers are isolated from each other

### Step-by-Step

**Step 1: Start the system**
```bash
cd d:\New folder\Restaurant\qr-mvp
docker-compose -f docker-compose.dev.yml up --build
```

**Step 2: List running containers in another terminal**
```bash
docker ps
```

**Expected Output:**
```
CONTAINER ID   IMAGE                    NAMES
abc123...      node:20-alpine           restaurant_qr_api_dev
def456...      mysql:8.0                restaurant_qr_mysql_dev
ghi789...      redis:7-alpine           restaurant_qr_redis_dev
```

**What's happening:**
- 3 separate containers running
- Each has its own isolated environment
- Each has its own filesystem
- Each has its own processes

**Step 3: Check container details**
```bash
# Get detailed info about API container
docker inspect restaurant_qr_api_dev

# Find these sections:
# - Mounts: volumes mapped from host
# - Env: environment variables
# - NetworkSettings: IP address in container network
# - Image: base image used
```

**Step 4: View container resource usage**
```bash
docker stats restaurant_qr_api_dev
```

**What you see:**
```
CONTAINER                   CPU %     MEM USAGE / LIMIT
restaurant_qr_api_dev       0.5%      120MiB / 8GiB
restaurant_qr_mysql_dev     1.2%      250MiB / 8GiB
restaurant_qr_redis_dev     0.1%      50MiB / 8GiB
```

**Learning:**
- Each container uses separate memory
- Containers can be monitored independently
- Lightweight: API only uses 120MB!

---

## Exercise 2: Understanding Volumes

### Objective: Learn data persistence and hot reload

### Part A: Data Persistence

**Step 1: Add data to MySQL**
```bash
# Access MySQL inside the container
docker exec -it restaurant_qr_mysql_dev mysql -u restaurant -ppassword restaurant_qr

# Inside MySQL CLI, run:
INSERT INTO sessions (id, table_id, token, is_expired) 
VALUES ('test-id', 'table-1', 'test-token', FALSE);

# Verify it's there:
SELECT * FROM sessions;

# Exit MySQL:
exit;
```

**Step 2: Stop the containers**
```bash
docker-compose -f docker-compose.dev.yml stop

# Containers stop but aren't deleted
# Volumes persist on disk
```

**Step 3: Start the containers again**
```bash
docker-compose -f docker-compose.dev.yml up -d
```

**Step 4: Check if data persists**
```bash
# Access MySQL again
docker exec -it restaurant_qr_mysql_dev mysql -u restaurant -ppassword restaurant_qr

# Check the data:
SELECT * FROM sessions;
```

**Expected:**
The data you inserted is still there! The volume persisted it.

**Why:**
- Without volume: Data lost when container stops
- With named volume (mysql_data): Data stored on host machine
- Next restart: Volume remounted, data back

**Learning:**
```
Without Volume:
Container Start → Database empty
Insert data
Container Stop → All data gone!
Container Start → Database empty again

With Named Volume:
Container Start → Volume mounted, data there!
Insert data
Container Stop → Volume persists on host
Container Start → Volume remounted, data still there!
```

### Part B: Hot Reload

**Step 1: Watch the logs in Terminal 1**
```bash
docker-compose -f docker-compose.dev.yml logs -f api
```

**Step 2: Edit API code in Terminal 2**
```bash
# Open api/src/index.ts in your editor
# Find: console.log(`Server running on port ${PORT}`);
# Change to: console.log(`🚀 Server running on port ${PORT}!`);
# Save the file
```

**Step 3: Watch Terminal 1**
You should see:
```
[watch] build completed
🚀 Server running on port 3001!
```

**What's happening:**
1. tsx is watching `api/src` for changes
2. File saved → File detected
3. TypeScript compiled
4. Process restarted
5. New code running instantly!

**Why it works:**
- Volume mount: `./api/src:/app/src`
- Changes appear in container instantly
- tsx watch mode: Watches for changes
- No image rebuild needed!

**Learning:**
```
Traditional Development:
Edit code
↓ (Rebuild image)
↓ (Start container)
↓ (5-10 minutes)
Test change

Docker Hot Reload:
Edit code
↓ (Volume + watch mode)
↓ (1-2 seconds)
Test change (100x faster!)
```

---

## Exercise 3: Understanding Docker Networking

### Objective: See how containers communicate

**Step 1: Access API container terminal**
```bash
docker exec -it restaurant_qr_api_dev sh
# You're now inside the container!
```

**Step 2: Try to ping Redis using service name**
```bash
# Inside container:
ping redis
# or
ping redis.restaurant_qr_network

# Result: Works! Replies from Redis container
```

**Why it works:**
- Docker DNS: Resolves "redis" to Redis container IP
- All on same network: restaurant_qr_network
- Service name is hostname on that network

**Step 3: Check network connectivity**
```bash
# Inside API container:
ping mysql
# Works! MySQL container responds

# Try telnet to MySQL port
apt-get update && apt-get install -y netcat-traditional
nc -zv mysql 3306
# Output: mysql port 3306 open
```

**Step 4: From your host machine (outside container)**
```bash
# Exit the container first:
exit

# Try to ping "mysql" from your computer:
ping mysql
# Fails! No Docker network on host machine
```

**Why:**
- Host can't use Docker DNS
- Can't use service names
- Must use localhost:port with port mapping

**Step 5: Check port mapping**
```bash
# From your host:
curl -s http://localhost:3001/api/health

# This works because of port mapping:
# Host port 3001 → Container port 3001
```

**Learning:**
```
Inside Docker Network (container to container):
API → mysql:3306       ✓ Works (DNS resolution)
API → redis:6379       ✓ Works
API → localhost:3001   ✗ Fails (wrong IP)

Outside Docker Network (host to containers):
host → localhost:3001  ✓ Works (port mapping)
host → localhost:3306  ✓ Works
host → mysql:3306      ✗ Fails (no DNS)
host → container-ip    ✗ Fails (private network)
```

---

## Exercise 4: Understanding Redis Cache

### Objective: Learn Redis operations and caching

**Step 1: Start Redis CLI**
```bash
docker exec -it restaurant_qr_redis_dev redis-cli
# You're now in Redis CLI
```

**Step 2: Basic operations**
```bash
# Set a key
SET mykey "myvalue"
# Response: OK

# Get the key
GET mykey
# Response: "myvalue"

# Delete the key
DEL mykey
# Response: (integer) 1

# Try to get deleted key
GET mykey
# Response: (nil)
```

**Learning:**
```
Redis stores key-value pairs in RAM
GET/SET are instant (<1ms)
When you restart: Data might be lost (unless persistence enabled)
```

**Step 3: Understanding TTL (Time To Live)**
```bash
# Set key with 10-second expiry
SETEX tempkey 10 "will expire"
# Response: OK

# Check TTL
TTL tempkey
# Response: 9 (seconds remaining)

# Wait a moment
# Check again
TTL tempkey
# Response: 7 (fewer seconds)

# Wait 10+ seconds
GET tempkey
# Response: (nil) - Expired!
```

**Learning:**
```
SETEX = SET with EXpiry
Useful for:
- Session tokens (expire after 1 hour)
- Verification codes (expire after 5 minutes)
- Cache (expire when stale)

Automatic cleanup: No manual deletion needed!
```

**Step 4: Key naming patterns**
```bash
# Good key names in your project:

# Store session data
SETEX session:abc123 3600 '{"tableId":"table-5","sessionId":"xyz"}'

# Store table's current session
SETEX table:table-5 3600 '{"token":"abc123","sessionId":"xyz"}'

# Find all sessions
KEYS session:*
# Response: session:abc123, session:def456, ...

# Find all tables
KEYS table:*
# Response: table:table-5, table:table-10, ...

# Clear all sessions (caution!)
DEL session:*
```

**Learning:**
```
Key Naming:
pattern:id:field

Benefits:
- Clear what each key represents
- Can query related keys with pattern matching
- Easy management and debugging

Your project:
session:{token}  → Session metadata
table:{tableId}  → Current active session
```

**Step 5: Understanding data types**
```bash
# STRING (what we use for tokens)
SET key "simple value"

# HASH (could use for session with multiple fields)
HSET session:abc field1 "value1" field2 "value2"
HGET session:abc field1
# Response: "value1"

# LIST
LPUSH orders "order1"
LPUSH orders "order2"
LRANGE orders 0 -1
# Response: order2, order1

# SET (unique values)
SADD active:tables "table-1" "table-5"
SMEMBERS active:tables

# Your project: Uses STRING
# Stores JSON as string
```

**Step 6: Monitor Redis commands**
```bash
# In one terminal:
MONITOR
# Shows all commands in real-time

# In another terminal:
curl http://localhost:3001/api/scan/table-1

# In MONITOR terminal, you'll see:
"SETEX" "session:abc123" "3600" "{...}"
"SETEX" "table:table-1" "3600" "{...}"

# Cool! You see the caching happening!
```

**Step 7: Check Redis memory**
```bash
# Exit monitor (Ctrl+C if needed)

# Check memory usage
INFO memory
# Shows: used_memory_human (e.g., "1.2M")

# List all keys with sizes
KEYS *
MEMORY USAGE session:abc123

# Stats
DBSIZE
# Shows: (integer) 15 (15 keys in database)
```

**Step 8: Clean up (Exit Redis CLI)**
```bash
EXIT
# or Ctrl+C
```

**Learning:**
```
Redis is fast:
- In-memory storage: < 1ms access
- Scales horizontally: Multiple Redis nodes
- Atomic operations: Thread-safe
- Persistence: Optional (AOF or RDB)

Your project uses it for:
- Session token caching
- Table session tracking
- Fast verification before database query
```

---

## Exercise 5: Modifying Docker Compose

### Objective: Learn how to customize Docker setup

**Step 1: Change API port**
```bash
# Edit .env
PORT=3002

# Restart API
docker-compose -f docker-compose.dev.yml restart api

# Test new port
curl http://localhost:3002/api/health
# Works!

curl http://localhost:3001/api/health
# Fails (old port)

# Change back
PORT=3001
docker-compose restart api
```

**Step 2: Set resource limits**
```yaml
# Edit docker-compose.dev.yml
# Find "api:" service
# Add resources section:

api:
  # ... existing config ...
  deploy:
    resources:
      limits:
        cpus: '0.5'        # Max 50% of one CPU
        memory: 512M       # Max 512MB RAM
      reservations:
        cpus: '0.25'       # Request 25% minimum
        memory: 256M       # Request 256MB minimum

# Restart
docker-compose -f docker-compose.dev.yml restart
```

**Step 3: Add custom environment variable**
```yaml
# In docker-compose.dev.yml
# Find "api:" service
# In environment section, add:

LOG_LEVEL: debug

# In api/src/index.ts, use it:
const logLevel = process.env.LOG_LEVEL || 'info';

# Restart to apply
```

**Step 4: View compose configuration**
```bash
# See how docker-compose interprets your file
docker-compose -f docker-compose.dev.yml config

# Shows expanded version with all variables resolved
```

**Learning:**
```
Docker Compose lets you:
- Configure services declaratively
- Override with environment variables
- Set resource limits
- Define networks and volumes
- Handle service dependencies
- All in one file!
```

---

## Exercise 6: Container Inspection

### Objective: Debug containers like a pro

**Step 1: View container logs**
```bash
# View logs from all services
docker-compose -f docker-compose.dev.yml logs

# Follow logs (like tail -f)
docker-compose -f docker-compose.dev.yml logs -f

# View logs for specific service
docker-compose -f docker-compose.dev.yml logs -f api

# View last 100 lines
docker-compose -f docker-compose.dev.yml logs --tail=100
```

**Step 2: Get container information**
```bash
# Detailed inspection
docker inspect restaurant_qr_api_dev

# Returns JSON with:
- Config: Image, entrypoint, environment
- Mounts: Volumes attached
- NetworkSettings: IP, ports, networks
- State: Running, status, health
```

**Step 3: View running processes inside container**
```bash
# See what processes are running
docker top restaurant_qr_api_dev

# Shows processes inside container (not your computer!)
```

**Step 4: Get container events**
```bash
# Watch container events in real-time
docker events --filter "container=restaurant_qr_api_dev"

# Will show:
# start, die, kill, restart, etc.
```

**Step 5: Check health status**
```bash
# Get container status
docker inspect --format='{{.State.Status}}' restaurant_qr_api_dev
# Output: running

# Check health
docker inspect --format='{{.State.Health.Status}}' restaurant_qr_mysql_dev
# Output: healthy

# Get health details
docker inspect restaurant_qr_mysql_dev | grep -A 10 '"Health"'
```

**Learning:**
```
Docker inspection tools:
- logs: See what's happening
- inspect: Get detailed config
- top: See running processes
- events: Monitor changes
- stats: Monitor resource usage
```

---

## Exercise 7: Data Backup & Restore

### Objective: Learn to backup and restore container data

**Step 1: Backup MySQL data**
```bash
# Create backup file
docker exec restaurant_qr_mysql_dev mysqldump \
  -u restaurant -ppassword restaurant_qr \
  > backup_restaurant.sql

# File created in current directory with database dump
```

**Step 2: View backup**
```bash
# See what's in backup
type backup_restaurant.sql

# Shows SQL commands to recreate database
```

**Step 3: Clear data**
```bash
# Access MySQL
docker exec -it restaurant_qr_mysql_dev mysql -u restaurant -ppassword restaurant_qr

# Delete a table
DROP TABLE sessions;

# Verify it's gone
SHOW TABLES;
# sessions table is missing!

exit;
```

**Step 4: Restore from backup**
```bash
# Restore the backup
docker exec -i restaurant_qr_mysql_dev mysql \
  -u restaurant -ppassword restaurant_qr \
  < backup_restaurant.sql

# Data restored!
```

**Step 5: Backup Redis data**
```bash
# Trigger save
docker exec restaurant_qr_redis_dev redis-cli SAVE

# Copy dump file
docker cp restaurant_qr_redis_dev:/data/dump.rdb ./redis_backup.rdb

# Now you have backup of Redis data
```

**Step 6: Reset everything**
```bash
# Stop and remove everything
docker-compose -f docker-compose.dev.yml down -v

# -v removes volumes (deletes data)

# Start fresh
docker-compose -f docker-compose.dev.yml up
```

**Learning:**
```
Backup strategies:
- mysqldump for SQL backups
- Redis RDB for snapshots
- Named volumes for automatic persistence
- Regular backups for disaster recovery
```

---

## Exercise 8: Debugging Connection Issues

### Objective: Troubleshoot connectivity problems

**Step 1: Test MySQL connection from API**
```bash
# Exec into API container
docker exec -it restaurant_qr_api_dev sh

# Install tools
apk add --no-cache mysql-client

# Try to connect to MySQL
mysql -h mysql -u restaurant -ppassword -e "SELECT 1;"
# Response: 1

# Try invalid host
mysql -h localhost -u restaurant -ppassword -e "SELECT 1;"
# Fails! "Unknown MySQL server host"
```

**Why:**
- Inside container: Use service name "mysql"
- localhost: Only the container itself

**Step 2: Test Redis connection**
```bash
# Still inside API container

# Install redis-cli
apk add --no-cache redis

# Connect to Redis
redis-cli -h redis PING
# Response: PONG

# Try invalid host
redis-cli -h localhost PING
# Fails! "Connection refused"
```

**Step 3: Check network details**
```bash
# Exit container
exit

# See network info
docker network inspect restaurant_qr_network

# Shows:
# - Containers connected
# - IP addresses
# - Gateway
# - Subnet

# All containers on same network can reach each other
```

**Step 4: Simulate network issues**
```bash
# Disconnect API from network
docker network disconnect restaurant_qr_network restaurant_qr_api_dev

# API can no longer reach MySQL or Redis!

# Try to use API
curl http://localhost:3001/api/health
# May fail or timeout

# Reconnect
docker network connect restaurant_qr_network restaurant_qr_api_dev
```

**Learning:**
```
Network troubleshooting:
- Check service names vs localhost
- Use container names inside network
- Verify containers are connected to network
- Check port mappings for external access
- Monitor logs for connection errors
```

---

## Exercise 9: Scaling - Multiple Instances

### Objective: Learn how to run multiple instances

**Step 1: Create multiple API instances**
```bash
# Start 3 API instances
docker-compose -f docker-compose.dev.yml up -d --scale api=3

# Check containers
docker ps
# Shows 3 API containers!
```

**Step 2: Load balance**
```bash
# Each request might go to different API instance
curl http://localhost:3001/api/health
curl http://localhost:3001/api/health
curl http://localhost:3001/api/health

# They all work! Load balanced.
```

**Step 3: Stop scaling**
```bash
# Back to single instance
docker-compose -f docker-compose.dev.yml down
docker-compose -f docker-compose.dev.yml up
```

**Learning:**
```
Horizontal scaling:
- Multiple API instances
- Share MySQL and Redis
- Load balanced
- High availability
- Fault tolerance
```

---

## Exercise 10: Production vs Development

### Objective: Compare configurations

**Step 1: Review dev compose**
```bash
# Shows hot reload, volume mounts, etc.
cat docker-compose.dev.yml | head -30
```

**Key features:**
- Volume mounts for live editing
- `-d` not used (see logs easily)
- Environment: development

**Step 2: Review prod compose**
```bash
cat docker-compose.yml | head -30
```

**Key differences:**
- No volume mounts (immutable)
- Uses built images only
- Resource limits
- Restart policies

**Step 3: Switch between them**
```bash
# Development
docker-compose -f docker-compose.dev.yml up

# Production (different lifecycle)
docker-compose -f docker-compose.yml up
```

**Learning:**
```
Development Docker:
- Hot reload
- Easy debugging
- Volume mounts
- Relaxed resource limits

Production Docker:
- Immutable images
- Resource limits
- Health checks
- Restart policies
- Logging to files
- Security hardened
```

---

## Summary of Key Learnings

### Docker Concepts
✅ Images are blueprints, containers are instances
✅ Volumes provide persistent storage
✅ Networks enable container communication
✅ Port mapping connects host to containers
✅ Environment variables configure containers
✅ Health checks ensure reliability
✅ Compose orchestrates multiple containers

### Redis Concepts
✅ In-memory data store (very fast)
✅ Key-value pairs with optional TTL
✅ Data types: String, Hash, List, Set, Sorted Set
✅ Useful for caching and sessions
✅ Can survive restarts with persistence
✅ Redis CLI for debugging and management
✅ Pattern matching for bulk operations

### Your Project
✅ API: Node.js in container with hot reload
✅ MySQL: Persistent database with volume
✅ Redis: Fast cache with 1-hour TTL
✅ Network: All services communicate seamlessly
✅ Development: Easy debugging and testing
✅ Production: Ready for deployment

---

**Congratulations! You're now a Docker & Redis expert! 🐳 + 🔴 = 🚀**
