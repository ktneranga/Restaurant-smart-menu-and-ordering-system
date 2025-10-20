// ============================================
// LEARNING: Import statements for restaurant QR system
// ============================================

// Express framework - used for building REST APIs
// Request, Response, NextFunction are TypeScript types
import express, { Request, Response, NextFunction } from 'express';

// Cookie parser - middleware to parse cookies
import cookieParser from 'cookie-parser';

// CORS - Cross-Origin Resource Sharing
// Allows requests from different domains (security)
import cors from 'cors';

// Helmet - security middleware for HTTP headers
// Prevents common web vulnerabilities
import helmet from 'helmet';

// Rate limiting - prevent abuse by limiting requests
// Example: 100 requests per 15 minutes per IP
import rateLimit from 'express-rate-limit';

// UUID - generates unique identifiers
// v4 uses random generation (not sequential)
// Example: 550e8400-e29b-41d4-a716-446655440000
import { v4 as uuidv4 } from 'uuid';

// Redis client - connect to Redis cache
// ioredis is a popular Redis library for Node.js
// Used for fast token lookup
import redis from 'ioredis';

// MySQL connection - connect to MySQL database
// mysql2/promise provides async/await support
// Used for persistent storage
import mysql from 'mysql2/promise';

// dotenv - load environment variables from .env file
// Security: secrets stay in .env, not in code
import dotenv from 'dotenv';

// Load .env file into process.env
dotenv.config();

// Create Express application
// This is your API server instance
const app = express();

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(cookieParser());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
});
app.use(limiter);

// Redis connection
const redisClient = new redis({
  host: process.env.REDIS_HOST || 'redis',
  port: Number(process.env.REDIS_PORT) || 6379,
  retryStrategy: (times) => Math.min(times * 50, 2000),
});

redisClient.on('error', (err) => {
  console.error('Redis error:', err);
});

redisClient.on('connect', () => {
  console.log('Connected to Redis');
});

// MySQL connection pool
let mysqlPool: mysql.Pool;

async function initializeDB() {
  try {
    mysqlPool = mysql.createPool({
      host: process.env.MYSQL_HOST || 'mysql',
      port: Number(process.env.MYSQL_PORT) || 3306,
      user: process.env.MYSQL_USER || 'root',
      password: process.env.MYSQL_PASSWORD || 'password',
      database: process.env.MYSQL_DATABASE || 'restaurant_qr',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });

    console.log('MySQL pool created');

    // Create tables if not exists
    const connection = await mysqlPool.getConnection();
    
    await connection.query(`
      CREATE TABLE IF NOT EXISTS sessions (
        id VARCHAR(36) PRIMARY KEY,
        table_id VARCHAR(50) NOT NULL,
        token VARCHAR(255) UNIQUE NOT NULL,
        is_expired BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        expires_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_table_id (table_id),
        INDEX idx_token (token)
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS submissions (
        id VARCHAR(36) PRIMARY KEY,
        session_id VARCHAR(36) NOT NULL,
        table_id VARCHAR(50) NOT NULL,
        form_data JSON NOT NULL,
        submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (session_id) REFERENCES sessions(id),
        INDEX idx_session_id (session_id),
        INDEX idx_table_id (table_id)
      )
    `);

    connection.release();
    console.log('Database tables initialized');
  } catch (error) {
    console.error('Database initialization error:', error);
    throw error;
  }
}

// Types
interface Session {
  id: string;
  table_id: string;
  token: string;
  is_expired: boolean;
  created_at: Date;
}

// Routes

// 1. QR Code Scan Route - Generate token and redirect to web app
app.get('/api/scan/:tableId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { tableId } = req.params;

    if (!tableId) {
      return res.status(400).json({ error: 'Table ID is required' });
    }

    // Generate unique token
    const token = uuidv4();
    const sessionId = uuidv4();

    // Check if table has an active session
    const [existingSessions] = await mysqlPool.query(
      'SELECT * FROM sessions WHERE table_id = ? AND is_expired = FALSE',
      [tableId]
    );

    // If active session exists, expire it
    if ((existingSessions as Session[]).length > 0) {
      await mysqlPool.query(
        'UPDATE sessions SET is_expired = TRUE WHERE table_id = ? AND is_expired = FALSE',
        [tableId]
      );
    }

    // Create new session in MySQL
    await mysqlPool.query(
      'INSERT INTO sessions (id, table_id, token, is_expired) VALUES (?, ?, ?, FALSE)',
      [sessionId, tableId, token]
    );

    // Store token in Redis for fast lookup (expires in 1 hour)
    await redisClient.setex(`session:${token}`, 3600, JSON.stringify({ sessionId, tableId }));
    await redisClient.setex(`table:${tableId}`, 3600, JSON.stringify({ sessionId, token }));

    // Redirect to web app with token
    const webAppUrl = process.env.WEB_APP_URL || 'http://localhost:3000';
    const redirectUrl = `${webAppUrl}/order?token=${token}&table=${tableId}`;

    res.redirect(redirectUrl);
  } catch (error) {
    console.error('Scan error:', error);
    next(error);
  }
});

// 2. Verify token before showing form
app.get('/api/verify-token/:token', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { token } = req.params;

    if (!token) {
      return res.status(400).json({ error: 'Token is required' });
    }

    const cachedSession = await redisClient.get(`session:${token}`);

    if (cachedSession) {
      const sessionData = JSON.parse(cachedSession);
      return res.json({
        valid: true,
        sessionId: sessionData.sessionId,
        tableId: sessionData.tableId,
      });
    }

    const [results] = await mysqlPool.query(
      'SELECT id, table_id, is_expired FROM sessions WHERE token = ?',
      [token]
    );

    const session = (results as Session[])[0];

    if (!session || session.is_expired) {
      return res.status(401).json({ valid: false, error: 'Invalid or expired token' });
    }

    // Cache it back in Redis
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

// 3. Submit form with token
app.post('/api/submit-form', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { token, formData } = req.body;

    if (!token || !formData) {
      return res.status(400).json({ error: 'Token and form data are required' });
    }

    // Verify token
    const [results] = await mysqlPool.query(
      'SELECT id, table_id, is_expired FROM sessions WHERE token = ?',
      [token]
    );

    const session = (results as Session[])[0];

    if (!session || session.is_expired) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    // Save submission
    const submissionId = uuidv4();
    await mysqlPool.query(
      'INSERT INTO submissions (id, session_id, table_id, form_data) VALUES (?, ?, ?, ?)',
      [submissionId, session.id, session.table_id, JSON.stringify(formData)]
    );

    // Expire the token after successful submission
    await mysqlPool.query('UPDATE sessions SET is_expired = TRUE WHERE id = ?', [session.id]);

    // Remove from Redis
    await redisClient.del(`session:${token}`);
    await redisClient.del(`table:${session.table_id}`);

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

// 4. Get session submissions (admin/backend verification)
app.get('/api/submissions/:tableId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { tableId } = req.params;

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

// 5. Health check
app.get('/api/health', (req: Request, res: Response) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('Error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

// 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({ error: 'Route not found' });
});

// Start server with retry logic
const PORT = process.env.PORT || 3001;
const MAX_RETRIES = 30;
const INITIAL_DELAY = 1000; // 1 second

async function startWithRetry(attempt = 1) {
  try {
    await initializeDB();
    app.listen(PORT, () => {
      console.log(`✅ Server running on port ${PORT}`);
    });
  } catch (error) {
    if (attempt < MAX_RETRIES) {
      const delay = Math.min(INITIAL_DELAY * Math.pow(2, attempt - 1), 10000); // Max 10 seconds
      console.warn(`⚠️  Database connection failed (attempt ${attempt}/${MAX_RETRIES}). Retrying in ${delay}ms...`);
      setTimeout(() => startWithRetry(attempt + 1), delay);
    } else {
      console.error('❌ Failed to start server after maximum retries:', error);
      process.exit(1);
    }
  }
}

startWithRetry();

export default app;
