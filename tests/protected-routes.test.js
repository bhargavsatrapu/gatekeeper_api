const request = require('supertest');
const app = require('../src/server');
const { initDb } = require('../src/utils/database');

describe('Protected Routes', () => {
  let server;
  let adminToken;
  let userToken;
  let adminUser;
  let regularUser;
  
  beforeAll(async () => {
    await initDb();
    server = app.listen(0);
    
    // Login as admin
    const adminResponse = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'admin@example.com',
        password: 'Admin123!'
      });
    
    adminToken = adminResponse.body.accessToken;
    adminUser = adminResponse.body.user;
    
    // Login as regular user
    const userResponse = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'user@example.com',
        password: 'User123!'
      });
    
    userToken = userResponse.body.accessToken;
    regularUser = userResponse.body.user;
  });
  
  afterAll((done) => {
    server.close(done);
  });
  
  describe('User Management (Admin Only)', () => {
    it('should allow admin to get all users', async () => {
      const response = await request(app)
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);
      
      expect(response.body).toHaveProperty('users');
      expect(response.body).toHaveProperty('pagination');
      expect(Array.isArray(response.body.users)).toBe(true);
    });
    
    it('should deny regular user access to get all users', async () => {
      const response = await request(app)
        .get('/api/v1/users')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);
      
      expect(response.body).toHaveProperty('error');
      expect(response.body.statusCode).toBe(403);
    });
    
    it('should allow admin to create new user', async () => {
      const newUserData = {
        email: 'newuser@example.com',
        password: 'NewUser123!',
        firstName: 'New',
        lastName: 'User',
        role: 'user'
      };
      
      const response = await request(app)
        .post('/api/v1/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(newUserData)
        .expect(201);
      
      expect(response.body).toHaveProperty('id');
      expect(response.body.email).toBe(newUserData.email);
      expect(response.body.role).toBe(newUserData.role);
    });
    
    it('should deny regular user access to create new user', async () => {
      const newUserData = {
        email: 'testuser@example.com',
        password: 'TestUser123!',
        firstName: 'Test',
        lastName: 'User',
        role: 'user'
      };
      
      const response = await request(app)
        .post('/api/v1/users')
        .set('Authorization', `Bearer ${userToken}`)
        .send(newUserData)
        .expect(403);
      
      expect(response.body).toHaveProperty('error');
      expect(response.body.statusCode).toBe(403);
    });
  });
  
  describe('Product Management (Admin Only)', () => {
    it('should allow admin to create new product', async () => {
      const productData = {
        name: 'Test Product',
        description: 'This is a test product for testing purposes',
        price: 29.99,
        category: 'Test',
        stockQuantity: 10
      };
      
      const response = await request(app)
        .post('/api/v1/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(productData)
        .expect(201);
      
      expect(response.body).toHaveProperty('id');
      expect(response.body.name).toBe(productData.name);
      expect(response.body.price).toBe(productData.price);
    });
    
    it('should deny regular user access to create product', async () => {
      const productData = {
        name: 'Test Product 2',
        description: 'Another test product',
        price: 19.99,
        category: 'Test',
        stockQuantity: 5
      };
      
      const response = await request(app)
        .post('/api/v1/products')
        .set('Authorization', `Bearer ${userToken}`)
        .send(productData)
        .expect(403);
      
      expect(response.body).toHaveProperty('error');
      expect(response.body.statusCode).toBe(403);
    });
  });
  
  describe('Order Management', () => {
    let productId;
    
    beforeEach(async () => {
      // Get a product ID for testing
      const productsResponse = await request(app)
        .get('/api/v1/products')
        .expect(200);
      
      productId = productsResponse.body.products[0].id;
    });
    
    it('should allow authenticated user to create order', async () => {
      const orderData = {
        productId,
        quantity: 1
      };
      
      const response = await request(app)
        .post('/api/v1/products')
        .set('Authorization', `Bearer ${userToken}`)
        .send(orderData)
        .expect(201);
      
      expect(response.body).toHaveProperty('id');
      expect(response.body.userId).toBe(regularUser.id);
      expect(response.body.productId).toBe(productId);
    });
    
    it('should deny unauthenticated user access to create order', async () => {
      const orderData = {
        productId,
        quantity: 1
      };
      
      const response = await request(app)
        .post('/api/v1/orders')
        .send(orderData)
        .expect(401);
      
      expect(response.body).toHaveProperty('error');
      expect(response.body.statusCode).toBe(401);
    });
    
    it('should allow admin to update order status', async () => {
      // First create an order
      const orderData = {
        productId,
        quantity: 1
      };
      
      const createResponse = await request(app)
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${userToken}`)
        .send(orderData);
      
      const orderId = createResponse.body.id;
      
      // Update order status as admin
      const updateData = {
        status: 'confirmed'
      };
      
      const response = await request(app)
        .patch(`/api/v1/orders/${orderId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData)
        .expect(200);
      
      expect(response.body.status).toBe('confirmed');
    });
    
    it('should deny regular user access to update order status', async () => {
      // First create an order
      const orderData = {
        productId,
        quantity: 1
      };
      
      const createResponse = await request(app)
        .post('/api/v1/orders')
        .set('Authorization', `Bearer ${userToken}`)
        .send(orderData);
      
      const orderId = createResponse.body.id;
      
      // Try to update order status as regular user
      const updateData = {
        status: 'confirmed'
      };
      
      const response = await request(app)
        .patch(`/api/v1/orders/${orderId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send(updateData)
        .expect(403);
      
      expect(response.body).toHaveProperty('error');
      expect(response.body.statusCode).toBe(403);
    });
  });
  
  describe('Inventory Management (Admin Only)', () => {
    let productId;
    
    beforeEach(async () => {
      // Get a product ID for testing
      const productsResponse = await request(app)
        .get('/api/v1/products')
        .expect(200);
      
      productId = productsResponse.body.products[0].id;
    });
    
    it('should allow admin to update inventory', async () => {
      const inventoryData = {
        stockQuantity: 25
      };
      
      const response = await request(app)
        .patch(`/api/v1/inventory/${productId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(inventoryData)
        .expect(200);
      
      expect(response.body).toHaveProperty('stockQuantity', 25);
      expect(response.body.productId).toBe(productId);
    });
    
    it('should deny regular user access to update inventory', async () => {
      const inventoryData = {
        stockQuantity: 25
      };
      
      const response = await request(app)
        .patch(`/api/v1/inventory/${productId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send(inventoryData)
        .expect(403);
      
      expect(response.body).toHaveProperty('error');
      expect(response.body.statusCode).toBe(403);
    });
  });
  
  describe('Access Control', () => {
    it('should return 401 for missing token', async () => {
      const response = await request(app)
        .get('/api/v1/users')
        .expect(401);
      
      expect(response.body).toHaveProperty('error');
      expect(response.body.statusCode).toBe(401);
    });
    
    it('should return 401 for invalid token', async () => {
      const response = await request(app)
        .get('/api/v1/users')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);
      
      expect(response.body).toHaveProperty('error');
      expect(response.body.statusCode).toBe(401);
    });
  });
});
