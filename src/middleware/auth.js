const jwt = require('jsonwebtoken');
const { AppError } = require('./errorHandler');
const { logger } = require('./logger');
const { getDb } = require('../utils/database');

// Verify JWT token
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return next(new AppError('Access token required', 401));
    }

    // Check if token is blacklisted
    const db = getDb();
    const blacklistedToken = await db.get('blacklistedTokens').findOne({ token }).value();
    if (blacklistedToken) {
      return next(new AppError('Token has been invalidated', 401));
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    
    // Get user from database
    const user = await db.get('users').findOne({ id: decoded.userId }).value();
    if (!user) {
      return next(new AppError('User not found', 401));
    }

    // Add user to request object
    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return next(new AppError('Invalid token', 401));
    }
    if (error.name === 'TokenExpiredError') {
      return next(new AppError('Token expired', 401));
    }
    
    logger.error('Authentication error:', error);
    return next(new AppError('Authentication failed', 401));
  }
};

// Check if user has admin role
const requireAdmin = async (req, res, next) => {
  try {
    if (!req.user || !req.user.id) {
      return next(new AppError('Authentication required', 401));
    }

    // Verify admin status directly from database
    const db = getDb();
    const currentUser = await db.get('users').findOne({ id: req.user.id }).value();
    
    if (!currentUser) {
      return next(new AppError('User not found', 401));
    }
    
    if (currentUser.role !== 'admin') {
      return next(new AppError('Admin access required', 403));
    }
    
    next();
  } catch (error) {
    logger.error('Admin verification error:', error);
    return next(new AppError('Admin verification failed', 500));
  }
};

// Check if user is accessing their own resource or is admin
const requireOwnerOrAdmin = async (req, res, next) => {
  try {
    if (!req.user || !req.user.id) {
      return next(new AppError('Authentication required', 401));
    }

    const resourceUserId = req.params.id || req.params.userId;
    
    // If user is accessing their own resource, allow access
    if (resourceUserId && req.user.id === resourceUserId) {
      return next();
    }
    
    // If user claims to be admin, verify from database
    if (req.user.role === 'admin') {
      const db = getDb();
      const currentUser = await db.get('users').findOne({ id: req.user.id }).value();
      
      if (!currentUser) {
        return next(new AppError('User not found', 401));
      }
      
      if (currentUser.role !== 'admin') {
        return next(new AppError('Admin access required', 403));
      }
      
      return next();
    }
    
    return next(new AppError('Access denied', 403));
  } catch (error) {
    logger.error('Owner or admin verification error:', error);
    return next(new AppError('Access verification failed', 500));
  }
};

// Optional authentication (for routes that can work with or without auth)
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
      const db = getDb();
      const blacklistedToken = await db.get('blacklistedTokens').findOne({ token }).value();
      
      if (!blacklistedToken) {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
        const user = await db.get('users').findOne({ id: decoded.userId }).value();
        if (user) {
          req.user = user;
        }
      }
    }
    next();
  } catch (error) {
    // Continue without authentication
    next();
  }
};

module.exports = {
  authenticateToken,
  requireAdmin,
  requireOwnerOrAdmin,
  optionalAuth
};
