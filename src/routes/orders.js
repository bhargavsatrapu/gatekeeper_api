const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { AppError } = require('../middleware/errorHandler');
const { logger } = require('../middleware/logger');
const { getDb, getPaginationInfo, filterOrders } = require('../utils/database');
const {
  authenticateToken,
  requireAdmin
} = require('../middleware/auth');
const {
  validateOrderCreate,
  validateOrderStatusUpdate,
  validateOrderId,
  validateOrderFilters
} = require('../middleware/validation');

const router = express.Router();

// Apply authentication to all routes
router.use(authenticateToken);

// GET /orders - Get all orders (admin) or user's orders (user)
router.get('/', validateOrderFilters, async (req, res, next) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const db = getDb();
    
    let orders = await db.get('orders').find({}).value();
    
    // Apply filters
    const filters = {};
    if (status) filters.status = status;
    
    // Filter orders based on user role
    const filteredOrders = filterOrders(orders, filters, req.user.role === 'admin' ? null : req.user.id);
    
    // Populate product information for each order
    const ordersWithProducts = filteredOrders.map(order => {
      const product = db.get('products').findById(order.productId).value();
      return {
        ...order,
        product: product || null
      };
    });
    
    // Apply pagination
    const paginatedResult = getPaginationInfo(ordersWithProducts, parseInt(page), parseInt(limit));
    
    logger.info(`User ${req.user.email} retrieved orders list`);
    
    res.json({
      orders: paginatedResult.items,
      pagination: paginatedResult.pagination
    });
  } catch (error) {
    next(error);
  }
});

// POST /orders - Create a new order
router.post('/', validateOrderCreate, async (req, res, next) => {
  try {
    const { productId, quantity } = req.body;
    const db = getDb();
    
    // Check if product exists
    const product = await db.get('products').findById(productId).value();
    if (!product) {
      return next(new AppError('Product not found', 404));
    }
    
    // Check if sufficient stock is available
    if (product.stockQuantity < quantity) {
      return next(new AppError(`Insufficient stock. Available: ${product.stockQuantity}`, 400));
    }
    
    // Calculate total price
    const totalPrice = product.price * quantity;
    
    // Create order
    const newOrder = {
      id: uuidv4(),
      userId: req.user.id,
      productId,
      quantity: parseInt(quantity),
      totalPrice,
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    await db.get('orders').push(newOrder);
    
    // Update product stock
    const newStockQuantity = product.stockQuantity - quantity;
    await db.get('products').update(productId, { stockQuantity: newStockQuantity });
    
    // Populate product information for response
    const orderWithProduct = {
      ...newOrder,
      product
    };
    
    logger.info(`User ${req.user.email} created new order: ${newOrder.id}`);
    
    res.status(201).json(orderWithProduct);
  } catch (error) {
    next(error);
  }
});

// GET /orders/:id - Get order by ID
router.get('/:id', validateOrderId, async (req, res, next) => {
  try {
    const { id } = req.params;
    const db = getDb();
    
    const order = await db.get('orders').findById(id).value();
    if (!order) {
      return next(new AppError('Order not found', 404));
    }
    
    // Check if user can access this order
    if (req.user.role !== 'admin' && order.userId !== req.user.id) {
      return next(new AppError('Access denied', 403));
    }
    
    // Populate product information
    const product = await db.get('products').findById(order.productId).value();
    const orderWithProduct = {
      ...order,
      product: product || null
    };
    
    logger.info(`User ${req.user.email} retrieved order: ${id}`);
    
    res.json(orderWithProduct);
  } catch (error) {
    next(error);
  }
});

// PATCH /orders/:id - Update order status (admin only)
router.patch('/:id', requireAdmin, validateOrderId, validateOrderStatusUpdate, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const db = getDb();
    
    const order = await db.get('orders').findById(id).value();
    if (!order) {
      return next(new AppError('Order not found', 404));
    }
    
    // Validate status transition
    const validTransitions = {
      'pending': ['confirmed', 'cancelled'],
      'confirmed': ['shipped', 'cancelled'],
      'shipped': ['delivered'],
      'delivered': [],
      'cancelled': []
    };
    
    const currentStatus = order.status;
    const allowedTransitions = validTransitions[currentStatus];
    
    if (!allowedTransitions.includes(status)) {
      return next(new AppError(`Invalid status transition from ${currentStatus} to ${status}`, 400));
    }
    
    // If order is cancelled, restore product stock
    if (status === 'cancelled' && currentStatus !== 'cancelled') {
      const product = await db.get('products').findById(order.productId).value();
      if (product) {
        const newStockQuantity = product.stockQuantity + order.quantity;
        await db.get('products').update(order.productId, { stockQuantity: newStockQuantity });
      }
    }
    
    // Update order status
    const updates = {
      status,
      updatedAt: new Date().toISOString()
    };
    
    const updatedOrder = await db.get('orders').update(id, updates);
    if (!updatedOrder) {
      return next(new AppError('Failed to update order', 500));
    }
    
    // Populate product information for response
    const product = await db.get('products').findById(order.productId).value();
    const orderWithProduct = {
      ...updatedOrder,
      product: product || null
    };
    
    logger.info(`Admin ${req.user.email} updated order ${id} status to: ${status}`);
    
    res.json(orderWithProduct);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
