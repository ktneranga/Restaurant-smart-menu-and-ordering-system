// ============================================
// ANNOTATED API CODE - Learning Edition
// ============================================
// This file shows the same code as index.ts but with extensive comments
// explaining what each part does and why

// ============================================
// SECTION 1: IMPORTS & SETUP
// ============================================

// Express: Web framework for building APIs
// Request = incoming HTTP request
// Response = outgoing HTTP response
// NextFunction = middleware chain continuation
import express, { Request, Response, NextFunction } from 'express';

// Middleware to parse cookies from HTTP requests
import cookieParser from 'cookie-parser';

// CORS: Allow cross-origin requests (frontend on different domain)
import cors from 'cors';

// Helmet: Security middleware for HTTP headers
// Prevents XSS, clickjacking, etc.
import helmet from 'helmet';

// Rate limiting: Prevent abuse (100 req/15min per IP)
import rateLimit from 'express-rate-limit';

// UUID: Generate unique identifiers
// Used for tokens, session IDs, order IDs
// Example: "550e8400-e29b-41d4-a716-446655440000"
import { v4 as uuidv4 } from 'uuid';

// Redis: In-memory data store for caching
// ioredis is the Node.js Redis client
// Why: Fast token lookups (<1ms) instead of database (10-50ms)
import redis from 'ioredis';

// MySQL: Relational database for persistent storage
// mysql2/promise provides Promise support (async/await)
// Why: Store sessions and orders permanently
import mysql from 'mysql2/promise';

// Environment variables: Load from .env file
// Security: Database passwords stored in .env, not in code
import dotenv from 'dotenv';

// Actually load the .env file
dotenv.config();

// Create Express application instance
// This is the main server that handles HTTP requests
const app = express();

// ============================================
// SECTION 2: MIDDLEWARE SETUP
// ============================================

// Helmet: Set secure HTTP headers
// Examples:
// - X-Content-Type-Options: nosniff (prevent MIME sniffing)
// - X-Frame-Options: DENY (prevent clickjacking)
// - Strict-Transport-Security (HTTPS only)
app.use(helmet());

// CORS: Allow cross-origin requests
// Example: Frontend on localhost:3000 can request localhost:3001
// Security: Can restrict to specific origins
app.use(cors());

// Parse JSON in request bodies
// Makes req.body contain parsed JSON
// Example: POST /api/submit-form with JSON body
app.use(express.json());

// Parse cookies in request headers
// Makes req.cookies contain cookie values
app.use(cookieParser());

// ============================================
// SECTION 3: RATE LIMITING
// ============================================

// Create rate limiter instance
// Purpose: Prevent DOS attacks and abuse
// Configuration:
// - windowMs: 15 minutes (900,000 ms)
// - max: 100 requests max per IP per window
// - Result: Each IP can make 100 requests per 15 minutes
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes in milliseconds
  max: 100, // limit each IP to 100 requests per windowMs
});

// Apply rate limiter to ALL routes
// Every request counts toward the limit
app.use(limiter);

// ============================================
// SECTION 4: REDIS CONNECTION
// ============================================

// Create Redis client instance
// Connection parameters:
// - host: 'redis' (Docker service name)
// - port: 6379 (Redis default port)
// In local development: Can also use 'localhost'
// The name 'redis' works inside Docker because Docker DNS resolves it
const redisClient = new redis({
  host: process.env.REDIS_HOST || 'redis', // Docker service name or IP
  port: Number(process.env.REDIS_PORT) || 6379, // Redis port
  
  // Retry strategy: If connection fails, retry with exponential backoff
  // times = attempt number (1, 2, 3, ...)
  // 1st retry: 50ms, 2nd: 100ms, 3rd: 150ms, etc.
  // Max: 2000ms (2 seconds) between retries
  retryStrategy: (times) => Math.min(times * 50, 2000),
});

// Error handler for Redis connection issues
redisClient.on('error', (err) => {
  console.error('Redis error:', err);
  // In production: send to error tracking service (Sentry, etc.)
});

// Success handler when Redis connects
redisClient.on('connect', () => {
  console.log('Connected to Redis');
  // Now we can cache tokens!
});

// ============================================
// SECTION 5: MYSQL CONNECTION POOL
// ============================================

// MySQL connection pool variable (declared but not initialized yet)
// A "pool" maintains multiple connections for better performance
// Why pool instead of single connection?
// - Single: Can only handle 1 query at a time
// - Pool: Can handle 10 queries simultaneously
let mysqlPool: mysql.Pool;

// Initialize database and create tables
async function initializeDB() {
  try {
    // Create connection pool to MySQL
    // Parameters read from environment variables or use defaults
    mysqlPool = mysql.createPool({
      host: process.env.MYSQL_HOST || 'mysql', // Docker service name
      port: Number(process.env.MYSQL_PORT) || 3306, // MySQL default port
      user: process.env.MYSQL_USER || 'root',
      password: process.env.MYSQL_PASSWORD || 'password',
      database: process.env.MYSQL_DATABASE || 'restaurant_qr',
      
      // Pool configuration:
      // waitForConnections: Queue requests if all connections busy
      // connectionLimit: Max 10 simultaneous connections
      // queueLimit: Max 0 (unlimited) requests waiting
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });

    console.log('MySQL pool created');

    // Get a connection from the pool to create tables
    const connection = await mysqlPool.getConnection();
    
    // ============================================
    // CREATE SESSIONS TABLE
    // ============================================
    // This table tracks user sessions and their tokens
    // When: Customer scans QR code
    // Why: Store session state permanently
    await connection.query(`
      CREATE TABLE IF NOT EXISTS sessions (
        -- Primary key: Unique identifier for session
        id VARCHAR(36) PRIMARY KEY,
        
        -- Table identifier: Which restaurant table (e.g., "table-5")
        table_id VARCHAR(50) NOT NULL,
        
        -- Unique token: Generated UUID sent to customer
        -- Used for verifying form submissions
        token VARCHAR(255) UNIQUE NOT NULL,
        
        -- Is this token still valid?
        -- FALSE: Active token, customer can use it
        -- TRUE: Token expired, customer scanned again
        is_expired BOOLEAN DEFAULT FALSE,
        
        -- When this session was created
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        
        -- When this session expires (optional field)
        expires_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        
        -- Indexes for fast queries
        INDEX idx_table_id (table_id),  -- Quick lookup by table
        INDEX idx_token (token)         -- Quick lookup by token
      )
    `);

    // ============================================
    // CREATE SUBMISSIONS TABLE
    // ============================================
    // This table stores all customer order submissions
    // When: Customer submits form
    // Why: Keep history of all orders
    await connection.query(`
      CREATE TABLE IF NOT EXISTS submissions (
        -- Primary key: Unique order ID
        id VARCHAR(36) PRIMARY KEY,
        
        -- Foreign key: Link to sessions table
        -- Allows finding all orders for a session
        session_id VARCHAR(36) NOT NULL,
        
        -- Table that placed the order
        table_id VARCHAR(50) NOT NULL,
        
        -- Order data as JSON
        -- Stores: items, prices, special requests, etc.
        -- JSON allows flexible data structure
        form_data JSON NOT NULL,
        
        -- When order was placed
        submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        
        -- Foreign key constraint: session must exist
        FOREIGN KEY (session_id) REFERENCES sessions(id),
        
        -- Indexes for fast queries
        INDEX idx_session_id (session_id),  -- Find orders by session
        INDEX idx_table_id (table_id)       -- Find orders by table
      )
    `);

    // Return connection to pool (important for cleanup)
    connection.release();
    
    console.log('Database tables initialized');
  } catch (error) {
    console.error('Database initialization error:', error);
    throw error; // Stop startup if database fails
  }
}

// ============================================
// SECTION 6: TYPE DEFINITIONS (TypeScript)
// ============================================

// Session interface: describes shape of session data
// Benefits:
// - Type safety: Can't access non-existent properties
// - Documentation: Clear what properties exist
// - IDE autocomplete: Know what properties available
interface Session {
  id: string;              // UUID
  table_id: string;        // "table-5"
  token: string;           // UUID
  is_expired: boolean;     // true/false
  created_at: Date;        // Timestamp
}

// ============================================
// SECTION 7: ROUTES
// ============================================

// ============================================
// ROUTE 1: QR Code Scan - Generate Token
// ============================================

/**
 * GET /api/scan/:tableId
 * 
 * What happens:
 * 1. Customer scans QR code with this URL
 * 2. Backend generates unique token
 * 3. Stores session in MySQL and Redis
 * 4. Redirects customer to web app with token
 * 
 * Example:
 * QR Code URL: http://localhost:3001/api/scan/table-5
 * Redirects to: http://localhost:3000/order?token=abc-123&table=table-5
 */
app.get('/api/scan/:tableId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Extract table ID from URL parameter
    // Example: /api/scan/table-5 → tableId = "table-5"
    const { tableId } = req.params;

    // Validate input
    if (!tableId) {
      return res.status(400).json({ error: 'Table ID is required' });
    }

    // Generate unique token (UUID v4)
    // Why UUID: Cryptographically random, hard to guess
    // Example: 550e8400-e29b-41d4-a716-446655440000
    const token = uuidv4();
    
    // Generate unique session ID
    const sessionId = uuidv4();

    // Check if table already has active session
    // Why: One table can't have two active sessions
    // Query: Find all sessions for this table that aren't expired
    const [existingSessions] = await mysqlPool.query(
      'SELECT * FROM sessions WHERE table_id = ? AND is_expired = FALSE',
      [tableId]
    );

    // If table has active session, mark it as expired
    // Why: Previous order session ends when new order starts
    if ((existingSessions as Session[]).length > 0) {
      await mysqlPool.query(
        'UPDATE sessions SET is_expired = TRUE WHERE table_id = ? AND is_expired = FALSE',
        [tableId]
      );
    }

    // Insert new session into MySQL (persistent storage)
    // This creates a record that survives restarts
    await mysqlPool.query(
      'INSERT INTO sessions (id, table_id, token, is_expired) VALUES (?, ?, ?, FALSE)',
      [sessionId, tableId, token]
    );

    // Cache token in Redis with 1-hour TTL
    // Why: Fast lookups for verification (< 1ms vs 10ms MySQL)
    // SETEX = SET with EXpiry
    // Parameters: key, seconds_to_live, value
    await redisClient.setex(
      `session:${token}`, // Key name (clear what it is)
      3600,               // 1 hour in seconds
      JSON.stringify({ sessionId, tableId }) // Value as JSON
    );
    
    // Cache table's current session
    // Why: Quick lookup "what's the current session for this table"
    await redisClient.setex(
      `table:${tableId}`,
      3600,
      JSON.stringify({ sessionId, token })
    );

    // Redirect to web app with token
    // URL parameters are sent to web app
    const webAppUrl = process.env.WEB_APP_URL || 'http://localhost:3000';
    const redirectUrl = `${webAppUrl}/order?token=${token}&table=${tableId}`;

    // HTTP 302 redirect
    // Browser automatically follows this redirect
    res.redirect(redirectUrl);
    
  } catch (error) {
    console.error('Scan error:', error);
    next(error); // Pass to error handler
  }
});

// ============================================
// ROUTE 2: Verify Token
// ============================================

/**
 * GET /api/verify-token/:token
 * 
 * What happens:
 * 1. Web app calls this before showing order form
 * 2. Backend checks if token is valid
 * 3. Returns token is valid/invalid
 * 
 * Optimization:
 * - First checks Redis (fast, < 1ms)
 * - If miss, checks MySQL (slower, but has data)
 * - Re-caches in Redis if found in MySQL
 */
app.get('/api/verify-token/:token', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { token } = req.params;

    if (!token) {
      return res.status(400).json({ error: 'Token is required' });
    }

    // OPTIMIZATION: Check Redis first (fast cache)
    // If found: return immediately (< 1ms)
    const cachedSession = await redisClient.get(`session:${token}`);

    if (cachedSession) {
      // Parse JSON string back to object
      const sessionData = JSON.parse(cachedSession);
      return res.json({
        valid: true,
        sessionId: sessionData.sessionId,
        tableId: sessionData.tableId,
      });
    }

    // Cache miss: Check MySQL (fallback)
    // This handles case where:
    // 1. Redis was restarted (lost cache)
    // 2. TTL expired in Redis but session still in MySQL
    // 3. Multiple API instances (each has own Redis connection)
    const [results] = await mysqlPool.query(
      'SELECT id, table_id, is_expired FROM sessions WHERE token = ?',
      [token]
    );

    const session = (results as Session[])[0];

    // Check if token exists AND not expired
    if (!session || session.is_expired) {
      return res.status(401).json({ valid: false, error: 'Invalid or expired token' });
    }

    // OPTIMIZATION: Re-cache in Redis for future requests
    // Next lookup will hit Redis cache instantly
    await redisClient.setex(
      `session:${token}`,
      3600,
      JSON.stringify({ sessionId: session.id, tableId: session.table_id })
    );

    res.json({
      valid: true,
      sessionId: session.id,
      tableId: session.table_id,
    });
    
  } catch (error) {
    console.error('Token verification error:', error);
    next(error);
  }
});

// ============================================
// ROUTE 3: Submit Form (Place Order)
// ============================================

/**
 * POST /api/submit-form
 * 
 * What happens:
 * 1. Web app sends order with token
 * 2. Backend verifies token
 * 3. Saves order to database
 * 4. Expires token (one-time use)
 * 5. Removes from cache
 * 
 * Request body:
 * {
 *   token: "uuid",
 *   formData: {
 *     items: [{name, qty, price}, ...],
 *     totalPrice: 50.00,
 *     specialRequests: "No onions"
 *   }
 * }
 */
app.post('/api/submit-form', async (req: Request, res: Response, next: NextFunction) => {
  try {
    // Extract token and form data from request body
    const { token, formData } = req.body;

    // Validate both fields exist
    if (!token || !formData) {
      return res.status(400).json({ error: 'Token and form data are required' });
    }

    // Verify token before processing
    // Security: Prevent using expired/invalid tokens
    const [results] = await mysqlPool.query(
      'SELECT id, table_id, is_expired FROM sessions WHERE token = ?',
      [token]
    );

    const session = (results as Session[])[0];

    // Token invalid or expired: reject submission
    if (!session || session.is_expired) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    // Generate unique order ID
    const submissionId = uuidv4();
    
    // Save order to submissions table
    // Stores: order ID, session ID, table ID, form data as JSON
    await mysqlPool.query(
      'INSERT INTO submissions (id, session_id, table_id, form_data) VALUES (?, ?, ?, ?)',
      [submissionId, session.id, session.table_id, JSON.stringify(formData)]
    );

    // Mark token as expired (one-time use)
    // Update: Set is_expired = TRUE for this session
    await mysqlPool.query('UPDATE sessions SET is_expired = TRUE WHERE id = ?', [session.id]);

    // Remove token from Redis cache
    // Next lookup would need MySQL (slower)
    // But that's fine because token is expired anyway
    await redisClient.del(`session:${token}`);
    await redisClient.del(`table:${session.table_id}`);

    // Return success with submission ID
    res.json({
      success: true,
      message: 'Form submitted successfully',
      submissionId,
    });
    
  } catch (error) {
    console.error('Form submission error:', error);
    next(error);
  }
});

// ============================================
// ROUTE 4: Get Submissions (Admin/Kitchen)
// ============================================

/**
 * GET /api/submissions/:tableId
 * 
 * What happens:
 * 1. Admin/Kitchen calls this endpoint
 * 2. Backend returns all orders for that table
 * 3. Used for order display, kitchen management
 * 
 * Example response:
 * {
 *   success: true,
 *   submissions: [
 *     {id, sessionId, tableId, formData, submittedAt},
 *     {id, sessionId, tableId, formData, submittedAt}
 *   ]
 * }
 */
app.get('/api/submissions/:tableId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { tableId } = req.params;

    // Query all submissions for this table
    // Ordered by most recent first (DESC = descending)
    const [results] = await mysqlPool.query(
      `SELECT s.id, s.session_id, s.table_id, s.form_data, s.submitted_at 
       FROM submissions s 
       WHERE s.table_id = ? 
       ORDER BY s.submitted_at DESC`,
      [tableId]
    );

    res.json({
      success: true,
      submissions: results,
    });
    
  } catch (error) {
    console.error('Submissions retrieval error:', error);
    next(error);
  }
});

// ============================================
// ROUTE 5: Health Check
// ============================================

/**
 * GET /api/health
 * 
 * What happens:
 * 1. Returns server status
 * 2. Used by Docker health checks
 * 3. Used by monitoring systems
 * 
 * Returns:
 * { status: "OK", timestamp: "2025-10-19T10:30:00Z" }
 */
app.get('/api/health', (req: Request, res: Response) => {
  // Simple response with current time
  // Docker health check polls this regularly
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString() 
  });
});

// ============================================
// SECTION 8: ERROR HANDLING
// ============================================

// Error handling middleware
// Catches errors thrown by routes or other middleware
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('Error:', err);
  res.status(500).json({
    error: 'Internal server error',
    // In development: Show error message
    // In production: Don't show details (security)
    message: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

// 404 handler - route not found
// Must be last middleware
app.use((req: Request, res: Response) => {
  res.status(404).json({ error: 'Route not found' });
});

// ============================================
// SECTION 9: START SERVER
// ============================================

const PORT = process.env.PORT || 3001;

// Main startup function
async function start() {
  try {
    // Initialize database and create tables
    await initializeDB();
    
    // Start listening for HTTP requests
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1); // Exit with error code
  }
}

// Start the server
start();

// Export for testing
export default app;
