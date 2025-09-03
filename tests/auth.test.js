const request = require('supertest');
const app = require('../src/server');
const { initDb } = require('../src/utils/database');

describe('Authentication Endpoints', () => {
  let server;
  
  beforeAll(async () => {
    await initDb();
    server = app.listen(0); // Use random port for testing
  });
  
  afterAll((done) => {
    server.close(done);
  });
  
  describe('POST /api/v1/auth/register', () => {
    it('should register a new user successfully', async () => {
      const userData = {
        email: 'test@example.com',
        password: 'TestPass123',
        firstName: 'Test',
        lastName: 'User'
      };
      
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(userData)
        .expect(201);
      
      expect(response.body).toHaveProperty('id');
      expect(response.body.email).toBe(userData.email);
      expect(response.body.firstName).toBe(userData.firstName);
      expect(response.body.lastName).toBe(userData.lastName);
      expect(response.body.role).toBe('user');
      expect(response.body).not.toHaveProperty('password');
    });
    
    it('should return 400 for invalid email', async () => {
      const userData = {
        email: 'invalid-email',
        password: 'TestPass123',
        firstName: 'Test',
        lastName: 'User'
      };
      
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(userData)
        .expect(400);
      
      expect(response.body).toHaveProperty('error');
      expect(response.body.statusCode).toBe(400);
    });
    
    it('should return 400 for weak password', async () => {
      const userData = {
        email: 'test@example.com',
        password: 'weak',
        firstName: 'Test',
        lastName: 'User'
      };
      
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(userData)
        .expect(400);
      
      expect(response.body).toHaveProperty('error');
      expect(response.body.statusCode).toBe(400);
    });
    
    it('should return 409 for duplicate email', async () => {
      const userData = {
        email: 'admin@example.com', // This email exists in seeded data
        password: 'TestPass123',
        firstName: 'Test',
        lastName: 'User'
      };
      
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send(userData)
        .expect(409);
      
      expect(response.body).toHaveProperty('error');
      expect(response.body.statusCode).toBe(409);
    });
  });
  
  describe('POST /api/v1/auth/login', () => {
    it('should login successfully with valid credentials', async () => {
      const loginData = {
        email: 'admin@example.com',
        password: 'Admin123!'
      };
      
      const response = await request(app)
        .post('/api/v1/auth/login')
        .send(loginData)
        .expect(200);
      
      expect(response.body).toHaveProperty('message', 'Login successful');
      expect(response.body).toHaveProperty('accessToken');
      expect(response.body).toHaveProperty('refreshToken');
      expect(response.body).toHaveProperty('user');
      expect(response.body.user.email).toBe(loginData.email);
    });
    
    it('should return 401 for invalid email', async () => {
      const loginData = {
        email: 'nonexistent@example.com',
        password: 'Admin123!'
      };
      
      const response = await request(app)
        .post('/api/v1/auth/login')
        .send(loginData)
        .expect(401);
      
      expect(response.body).toHaveProperty('error');
      expect(response.body.statusCode).toBe(401);
    });
    
    it('should return 401 for invalid password', async () => {
      const loginData = {
        email: 'admin@example.com',
        password: 'WrongPassword123!'
      };
      
      const response = await request(app)
        .post('/api/v1/auth/login')
        .send(loginData)
        .expect(401);
      
      expect(response.body).toHaveProperty('error');
      expect(response.body.statusCode).toBe(401);
    });
  });
  
  describe('POST /api/v1/auth/logout', () => {
    let accessToken;
    
    beforeEach(async () => {
      // Login to get access token
      const loginResponse = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'admin@example.com',
          password: 'Admin123!'
        });
      
      accessToken = loginResponse.body.accessToken;
    });
    
    it('should logout successfully with valid token', async () => {
      const response = await request(app)
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
      
      expect(response.body).toHaveProperty('message', 'Logout successful');
    });
    
    it('should return 401 without token', async () => {
      const response = await request(app)
        .post('/api/v1/auth/logout')
        .expect(401);
      
      expect(response.body).toHaveProperty('error');
      expect(response.body.statusCode).toBe(401);
    });
  });
  
  describe('POST /api/v1/auth/refresh', () => {
    let refreshToken;
    
    beforeEach(async () => {
      // Login to get refresh token
      const loginResponse = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'admin@example.com',
          password: 'Admin123!'
        });
      
      refreshToken = loginResponse.body.refreshToken;
    });
    
    it('should refresh tokens successfully', async () => {
      const response = await request(app)
        .post('/api/v1/auth/refresh')
        .send({ refreshToken })
        .expect(200);
      
      expect(response.body).toHaveProperty('message', 'Token refreshed successfully');
      expect(response.body).toHaveProperty('accessToken');
      expect(response.body).toHaveProperty('refreshToken');
      expect(response.body).toHaveProperty('user');
      expect(response.body.accessToken).not.toBe(refreshToken);
    });
    
    it('should return 400 without refresh token', async () => {
      const response = await request(app)
        .post('/api/v1/auth/refresh')
        .send({})
        .expect(400);
      
      expect(response.body).toHaveProperty('error');
      expect(response.body.statusCode).toBe(400);
    });
  });
});
