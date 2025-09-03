const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { AppError } = require('../middleware/errorHandler');
const { logger } = require('../middleware/logger');
const { getDb, getPaginationInfo, filterProducts } = require('../utils/database');
const {
  authenticateToken,
  requireAdmin,
  optionalAuth
} = require('../middleware/auth');
const {
  validateProductCreate,
  validateProductUpdate,
  validateProductId,
  validateProductFilters
} = require('../middleware/validation');

const router = express.Router();

// GET /products - Get all products (public, with optional auth)
router.get('/', optionalAuth, validateProductFilters, async (req, res, next) => {
  try {
    const { page = 1, limit = 10, category, minPrice, maxPrice } = req.query;
    const db = getDb();
    
    let products = await db.get('products').find({}).value();
    
    // Apply filters
    const filters = {};
    if (category) filters.category = category;
    if (minPrice !== undefined) filters.minPrice = parseFloat(minPrice);
    if (maxPrice !== undefined) filters.maxPrice = parseFloat(maxPrice);
    
    const filteredProducts = filterProducts(products, filters);
    
    // Apply pagination
    const paginatedResult = getPaginationInfo(filteredProducts, parseInt(page), parseInt(limit));
    
    // Log if user is authenticated
    if (req.user) {
      logger.info(`User ${req.user.email} retrieved products list`);
    } else {
      logger.info('Anonymous user retrieved products list');
    }
    
    res.json({
      products: paginatedResult.items,
      pagination: paginatedResult.pagination
    });
  } catch (error) {
    next(error);
  }
});

// POST /products - Create a new product (admin only)
router.post('/', authenticateToken, requireAdmin, validateProductCreate, async (req, res, next) => {
  try {
    const { name, description, price, category, stockQuantity } = req.body;
    const db = getDb();
    
    // Check if product with same name already exists
    const existingProduct = await db.get('products').find({ name }).value();
    if (existingProduct && existingProduct.length > 0) {
      return next(new AppError('Product with this name already exists', 409));
    }
    
    // Create product
    const newProduct = {
      id: uuidv4(),
      name,
      description,
      price: parseFloat(price),
      category,
      stockQuantity: parseInt(stockQuantity),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    await db.get('products').push(newProduct);
    
    logger.info(`Admin ${req.user.email} created new product: ${name}`);
    
    res.status(201).json(newProduct);
  } catch (error) {
    next(error);
  }
});

// GET /products/:id - Get product by ID (public)
router.get('/:id', validateProductId, async (req, res, next) => {
  try {
    const { id } = req.params;
    const db = getDb();
    
    const product = await db.get('products').findById(id).value();
    if (!product) {
      return next(new AppError('Product not found', 404));
    }
    
    logger.info(`Product retrieved: ${id}`);
    
    res.json(product);
  } catch (error) {
    next(error);
  }
});

// PUT /products/:id - Update product (admin only, full update)
router.put('/:id', authenticateToken, requireAdmin, validateProductId, validateProductUpdate, async (req, res, next) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    const db = getDb();
    
    const product = await db.get('products').findById(id).value();
    if (!product) {
      return next(new AppError('Product not found', 404));
    }
    
    // Check if name is being updated and if it conflicts with existing product
    if (updates.name && updates.name !== product.name) {
      const existingProduct = await db.get('products').find({ name: updates.name }).value();
      if (existingProduct && existingProduct.length > 0) {
        return next(new AppError('Product with this name already exists', 409));
      }
    }
    
    // Convert numeric fields
    if (updates.price !== undefined) {
      updates.price = parseFloat(updates.price);
    }
    if (updates.stockQuantity !== undefined) {
      updates.stockQuantity = parseInt(updates.stockQuantity);
    }
    
    // Add updatedAt timestamp
    updates.updatedAt = new Date().toISOString();
    
    const updatedProduct = await db.get('products').update(id, updates);
    if (!updatedProduct) {
      return next(new AppError('Failed to update product', 500));
    }
    
    logger.info(`Admin ${req.user.email} updated product: ${id}`);
    
    res.json(updatedProduct);
  } catch (error) {
    next(error);
  }
});

// DELETE /products/:id - Delete product (admin only)
router.delete('/:id', authenticateToken, requireAdmin, validateProductId, async (req, res, next) => {
  try {
    const { id } = req.params;
    const db = getDb();
    
    const product = await db.get('products').findById(id).value();
    if (!product) {
      return next(new AppError('Product not found', 404));
    }
    
    // Check if product has associated orders
    const orders = await db.get('orders').find({ productId: id }).value();
    if (orders && orders.length > 0) {
      return next(new AppError('Cannot delete product with associated orders', 400));
    }
    
    const deletedProduct = await db.get('products').remove(id);
    if (!deletedProduct) {
      return next(new AppError('Failed to delete product', 500));
    }
    
    logger.info(`Admin ${req.user.email} deleted product: ${id}`);
    
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

module.exports = router;
