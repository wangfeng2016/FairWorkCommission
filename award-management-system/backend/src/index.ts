// Award Management System - Main Application Entry Point
// 遵循Linux之父的设计哲学：简洁、高效、无过度抽象

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import path from 'path';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';

import { errorHandler, notFoundHandler } from './utils/errorHandlers';
import { logger } from './utils/logger';
import { connectDatabase } from './utils/database';
import { validateEnvironment } from './utils/validation';
import { notificationService } from './services/notificationService';

// Import routes
import awardRoutes from './controllers/awardController';

import employeeRoutes from './controllers/employeeController';
import documentRoutes from './controllers/documentController';
import healthRoutes from './controllers/healthController';
import enhancedParsingPreviewRoutes from './routes/enhancedParsingPreview';

// Load environment variables
dotenv.config();

// Validate environment variables
validateEnvironment();

const app = express();
const server = createServer(app);
const io = new SocketIOServer(server, {
  cors: {
    origin: process.env["CORS_ORIGIN"] || 'http://localhost:3000',
    methods: ['GET', 'POST']
  }
});

const PORT = process.env["PORT"] || 3001;
const API_PREFIX = process.env["API_PREFIX"] || '/api/v1';

// Make io instance available globally for other modules
app.set('io', io);

// Initialize notification service
notificationService.initialize(io);

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env["RATE_LIMIT_WINDOW_MS"] || '900000'), // 15 minutes
  max: parseInt(process.env["RATE_LIMIT_MAX_REQUESTS"] || '100'), // limit each IP to 100 requests per windowMs
  message: {
    error: 'Too many requests from this IP, please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(limiter);

// CORS configuration
app.use(cors({
  origin: process.env["CORS_ORIGIN"] || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// Compression middleware
app.use(compression());

// Logging middleware
if (process.env["NODE_ENV"] !== 'test') {
  app.use(morgan('combined', {
    stream: {
      write: (message: string) => logger.info(message.trim())
    }
  }));
}

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static files for uploaded documents
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Health check endpoint (before API prefix)
app.use('/health', healthRoutes);

// API routes
app.use(`${API_PREFIX}/awards`, awardRoutes);

app.use(`${API_PREFIX}/employees`, employeeRoutes);
app.use(`${API_PREFIX}/documents`, documentRoutes);
app.use(`${API_PREFIX}/enhanced-parsing-preview`, enhancedParsingPreviewRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Award Management System API',
    version: '1.0.0',
    status: 'running',
    timestamp: new Date().toISOString(),
    endpoints: {
      health: '/health',
      api: API_PREFIX,
      docs: `${API_PREFIX}/docs`
    }
  });
});

// Error handling middleware (must be last)
app.use(notFoundHandler);
app.use(errorHandler);

// Graceful shutdown handling
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  process.exit(0);
});

// Unhandled promise rejection handling
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Uncaught exception handling
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

// WebSocket connection handling
io.on('connection', (socket) => {
  logger.info(`Client connected: ${socket.id}`);
  
  socket.on('disconnect', () => {
    logger.info(`Client disconnected: ${socket.id}`);
  });
  
  // Join document-specific rooms for targeted notifications
  socket.on('join_document_room', (documentId: number) => {
    socket.join(`document-${documentId}`);
    logger.info(`Client ${socket.id} joined document room: ${documentId}`);
  });
  
  socket.on('leave_document_room', (documentId: number) => {
    socket.leave(`document-${documentId}`);
    logger.info(`Client ${socket.id} left document room: ${documentId}`);
  });
});

// Start server
async function startServer() {
  try {
    // Test database connection
    await connectDatabase();
    logger.info('Database connection established');

    // Start HTTP server with Socket.IO
    server.listen(PORT, () => {
      logger.info(`Award Management System API server running on port ${PORT}`);
      logger.info(`Environment: ${process.env["NODE_ENV"] || 'development'}`);
      logger.info(`API Base URL: http://localhost:${PORT}${API_PREFIX}`);
      logger.info('WebSocket server initialized');
    });

    // Handle server errors
    server.on('error', (error: NodeJS.ErrnoException) => {
      if (error.syscall !== 'listen') {
        throw error;
      }

      const bind = typeof PORT === 'string' ? 'Pipe ' + PORT : 'Port ' + PORT;

      switch (error.code) {
        case 'EACCES':
          logger.error(`${bind} requires elevated privileges`);
          process.exit(1);
          break;
        case 'EADDRINUSE':
          logger.error(`${bind} is already in use`);
          process.exit(1);
          break;
        default:
          throw error;
      }
    });

  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Start the server only if this file is run directly
if (require.main === module) {
  startServer();
}

export default app;