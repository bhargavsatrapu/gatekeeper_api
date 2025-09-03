const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { AppError } = require('../middleware/errorHandler');
const { logger } = require('../middleware/logger');
const { getDb } = require('../utils/database');
const {
  validateUserRegistration,
  validateUserLogin
} = require('../middleware/validation');

const router = express.Router();

// Generate JWT tokens
const generateTokens = (userId) => {
  const accessToken = jwt.sign(
    { userId },
    process.env.JWT_SECRET || 'your-secret-key',
    { expiresIn: '15m' }
  );
  
  const refreshToken = jwt.sign(
    { userId, type: 'refresh' },
    process.env.JWT_REFRESH_SECRET || 'your-refresh-secret-key',
    { expiresIn: '7d' }
  );
  
  return { accessToken, refreshToken };
};

// POST /auth/register
router.post('/register', validateUserRegistration, async (req, res, next) => {
  try {
    const { email, password, firstName, lastName, role } = req.body;
    const db = getDb();
    // role = role
    // Check if user already exists
    const existingUser = await db.get('users').findOne({ email }).value();
    if (existingUser) {
      return next(new AppError('User with this email already exists', 409));
    }
    
    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);
    
    // Create user
    const newUser = {
      id: uuidv4(),
      email,
      password: hashedPassword,
      firstName,
      lastName,
      role,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    await db.get('users').push(newUser);
    
    // Remove password from response
    const { password: _, ...userResponse } = newUser;
    
    logger.info(`New user registered: ${email}`);
    
    res.status(201).json(userResponse);
  } catch (error) {
    next(error);
  }
});

// POST /auth/login
router.post('/login', validateUserLogin, async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const db = getDb();
    
    // Find user by email
    const user = await db.get('users').findOne({ email }).value();
    if (!user) {
      return next(new AppError('Invalid credentials', 401));
    }
    
    // Check password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return next(new AppError('Invalid credentials', 401));
    }
    
    // Generate tokens
    const { accessToken, refreshToken } = generateTokens(user.id);
    
    // Remove password from response
    const { password: __, ...userResponse } = user;
    
    logger.info(`User logged in: ${email}`);
    
    res.json({
      message: 'Login successful',
      accessToken,
      refreshToken,
      user: userResponse
    });
  } catch (error) {
    next(error);
  }
});

// POST /auth/logout
router.post('/logout', async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (token) {
      const db = getDb();
      
      // Add token to blacklist
      const blacklistedToken = {
        id: uuidv4(),
        token,
        blacklistedAt: new Date().toISOString()
      };
      
      await db.get('blacklistedTokens').push(blacklistedToken);
      
      logger.info('User logged out, token blacklisted');
    }
    
    res.json({
      message: 'Logout successful'
    });
  } catch (error) {
    next(error);
  }
});

// POST /auth/refresh
router.post('/refresh', async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    
    if (!refreshToken) {
      return next(new AppError('Refresh token is required', 400));
    }
    
    const db = getDb();
    
    // Check if refresh token is blacklisted
    const blacklistedToken = await db.get('blacklistedTokens').find({ token: refreshToken }).value();
    if (blacklistedToken) {
      return next(new AppError('Refresh token has been invalidated', 401));
    }
    
    // Verify refresh token
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET || 'your-refresh-secret-key');
    
    if (decoded.type !== 'refresh') {
      return next(new AppError('Invalid token type', 401));
    }
    
    // Get user
    const user = await db.get('users').findById(decoded.userId).value();
    if (!user) {
      return next(new AppError('User not found', 401));
    }
    
    // Generate new tokens
    const { accessToken: newAccessToken, refreshToken: newRefreshToken } = generateTokens(user.id);
    
    // Blacklist old refresh token
    const blacklistedOldToken = {
      id: uuidv4(),
      token: refreshToken,
      blacklistedAt: new Date().toISOString()
    };
    
    await db.get('blacklistedTokens').push(blacklistedOldToken);
    
    // Remove password from response
    const { password: ___, ...userResponse } = user;
    
    logger.info(`Tokens refreshed for user: ${user.email}`);
    
    res.json({
      message: 'Token refreshed successfully',
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      user: userResponse
    });
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return next(new AppError('Invalid refresh token', 401));
    }
    if (error.name === 'TokenExpiredError') {
      return next(new AppError('Refresh token expired', 401));
    }
    next(error);
  }
});

module.exports = router;
