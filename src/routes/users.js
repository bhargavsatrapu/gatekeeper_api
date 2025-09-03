const express = require('express');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { AppError } = require('../middleware/errorHandler');
const { logger } = require('../middleware/logger');
const { getDb, getPaginationInfo } = require('../utils/database');
const {
  authenticateToken,
  requireAdmin,
  requireOwnerOrAdmin
} = require('../middleware/auth');
const {
  validateUserCreate,
  validateUserUpdate,
  validateUserId,
  validatePagination
} = require('../middleware/validation');

const router = express.Router();

// Apply authentication to all routes
router.use(authenticateToken);

// GET /users - Get all users (admin only)
router.get('/', requireAdmin, validatePagination, async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const db = getDb();
    
    const users = await db.get('users').find({}).value();
    
    // Remove passwords from response
    const usersWithoutPasswords = users.map(user => {
      const { password, ...userWithoutPassword } = user;
      return userWithoutPassword;
    });
    
    const paginatedResult = getPaginationInfo(usersWithoutPasswords, parseInt(page), parseInt(limit));
    
    logger.info(`Admin ${req.user.email} retrieved users list`);
    
    res.json({
      users: paginatedResult.items,
      pagination: paginatedResult.pagination
    });
  } catch (error) {
    next(error);
  }
});

// POST /users - Create a new user (admin only)
router.post('/', requireAdmin, validateUserCreate, async (req, res, next) => {
  try {
    const { email, password, firstName, lastName, role } = req.body;
    const db = getDb();
    
    // Check if user already exists
    const existingUser = await db.get('users').find({ email }).value();
    if (existingUser && existingUser.length > 0) {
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
    
    logger.info(`Admin ${req.user.email} created new user: ${email}`);
    
    res.status(201).json(userResponse);
  } catch (error) {
    next(error);
  }
});

// GET /users/:id - Get user by ID
router.get('/:id', validateUserId, requireOwnerOrAdmin, async (req, res, next) => {
  try {
    const { id } = req.params;
    const db = getDb();
    
    const user = await db.get('users').findById(id).value();
    if (!user) {
      return next(new AppError('User not found', 404));
    }
    
    // Remove password from response
    const { password, ...userResponse } = user;
    
    logger.info(`User ${req.user.email} retrieved user: ${id}`);
    
    res.json(userResponse);
  } catch (error) {
    next(error);
  }
});

// PUT /users/:id - Update user (full update)
router.put('/:id', validateUserId, requireOwnerOrAdmin, validateUserUpdate, async (req, res, next) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    const db = getDb();
    
    const user = await db.get('users').findById(id).value();
    if (!user) {
      return next(new AppError('User not found', 404));
    }
    
    // Hash password if it's being updated
    if (updates.password) {
      const saltRounds = 12;
      updates.password = await bcrypt.hash(updates.password, saltRounds);
    }
    
    // Add updatedAt timestamp
    updates.updatedAt = new Date().toISOString();
    
    const updatedUser = await db.get('users').update(id, updates);
    if (!updatedUser) {
      return next(new AppError('Failed to update user', 500));
    }
    
    // Remove password from response
    const { password, ...userResponse } = updatedUser;
    
    logger.info(`User ${req.user.email} updated user: ${id}`);
    
    res.json(userResponse);
  } catch (error) {
    next(error);
  }
});

// PATCH /users/:id - Partially update user
router.patch('/:id', validateUserId, requireOwnerOrAdmin, validateUserUpdate, async (req, res, next) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    const db = getDb();
    
    const user = await db.get('users').findById(id).value();
    if (!user) {
      return next(new AppError('User not found', 404));
    }
    
    // Hash password if it's being updated
    if (updates.password) {
      const saltRounds = 12;
      updates.password = await bcrypt.hash(updates.password, saltRounds);
    }
    
    // Add updatedAt timestamp
    updates.updatedAt = new Date().toISOString();
    
    const updatedUser = await db.get('users').update(id, updates);
    if (!updatedUser) {
      return next(new AppError('Failed to update user', 500));
    }
    
    // Remove password from response
    const { password, ...userResponse } = updatedUser;
    
    logger.info(`User ${req.user.email} partially updated user: ${id}`);
    
    res.json(userResponse);
  } catch (error) {
    next(error);
  }
});

// DELETE /users/:id - Delete user (admin only)
router.delete('/:id', validateUserId, requireAdmin, async (req, res, next) => {
  try {
    const { id } = req.params;
    const db = getDb();
    
    const user = await db.get('users').findById(id).value();
    if (!user) {
      return next(new AppError('User not found', 404));
    }
    
    // Prevent admin from deleting themselves
    if (id === req.user.id) {
      return next(new AppError('Cannot delete your own account', 400));
    }
    
    const deletedUser = await db.get('users').remove(id);
    if (!deletedUser) {
      return next(new AppError('Failed to delete user', 500));
    }
    
    logger.info(`Admin ${req.user.email} deleted user: ${id}`);
    
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

module.exports = router;
