const express = require('express');
const { AppError } = require('../middleware/errorHandler');
const { logger } = require('../middleware/logger');
const { getDb } = require('../utils/database');
const {
  authenticateToken,
  requireAdmin
} = require('../middleware/auth');
const {
  validateInventoryUpdate,
  validateProductIdParam
} = require('../middleware/validation');

const router = express.Router();

// Apply authentication to all routes
router.use(authenticateToken);

// GET /inventory - Get inventory status for all products
router.get('/', async (req, res, next) => {
  try {
    const db = getDb();
    
    const products = await db.get('products').find({}).value();
    
    // Create inventory summary
    const inventory = products.map(product => ({
      productId: product.id,
      productName: product.name,
      stockQuantity: product.stockQuantity,
      updatedAt: product.updatedAt
    }));
    
    logger.info(`User ${req.user.email} retrieved inventory status`);
    
    res.json({
      inventory
    });
  } catch (error) {
    next(error);
  }
});

// PATCH /inventory/:productId - Update product inventory (admin only)
router.patch('/:productId', requireAdmin, validateProductIdParam, validateInventoryUpdate, async (req, res, next) => {
  try {
    const { productId } = req.params;
    const { stockQuantity } = req.body;
    const db = getDb();
    
    // Check if product exists
    const product = await db.get('products').findById(productId).value();
    if (!product) {
      return next(new AppError('Product not found', 404));
    }
    
    // Validate stock quantity
    if (stockQuantity < 0) {
      return next(new AppError('Stock quantity cannot be negative', 400));
    }
    
    // Check if there are pending orders that might be affected
    const pendingOrders = await db.get('orders').find({ 
      productId, 
      status: 'pending' 
    }).value();
    
    const totalOrderedQuantity = pendingOrders.reduce((sum, order) => sum + order.quantity, 0);
    
    if (stockQuantity < totalOrderedQuantity) {
      return next(new AppError(`Stock quantity cannot be less than total pending orders (${totalOrderedQuantity})`, 400));
    }
    
    // Update product stock
    const updates = {
      stockQuantity: parseInt(stockQuantity),
      updatedAt: new Date().toISOString()
    };
    
    const updatedProduct = await db.get('products').update(productId, updates);
    if (!updatedProduct) {
      return next(new AppError('Failed to update product inventory', 500));
    }
    
    // Create inventory response
    const inventoryResponse = {
      productId: updatedProduct.id,
      productName: updatedProduct.name,
      stockQuantity: updatedProduct.stockQuantity,
      updatedAt: updatedProduct.updatedAt
    };
    
    logger.info(`Admin ${req.user.email} updated inventory for product ${productId}: ${stockQuantity}`);
    
    res.json(inventoryResponse);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
