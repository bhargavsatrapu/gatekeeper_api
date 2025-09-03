# Production REST API

A production-grade REST API built with Node.js, Express, and JWT authentication. This API demonstrates industrial best practices including comprehensive validation, error handling, logging, security middleware, and testing.

## 🚀 Features

- **JWT Authentication** with access and refresh tokens
- **Role-based Access Control** (Admin/User roles)
- **Comprehensive Validation** using express-validator
- **Centralized Error Handling** with standardized error responses
- **Security Middleware** including Helmet, CORS, and rate limiting
- **Structured Logging** with Winston
- **Database Persistence** using json-server with file-based storage
- **Full CRUD Operations** for Users, Products, Orders, and Inventory
- **Comprehensive Testing** with Jest and Supertest
- **Docker Support** with Dockerfile and docker-compose
- **OpenAPI 3.0 Specification** with detailed schemas

## 📋 API Endpoints

### Authentication
- `POST /api/v1/auth/register` - User registration
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/logout` - User logout
- `POST /api/v1/auth/refresh` - Token refresh

### Users (Admin Only)
- `GET /api/v1/users` - Get all users
- `POST /api/v1/users` - Create new user
- `GET /api/v1/users/:id` - Get user by ID
- `PUT /api/v1/users/:id` - Update user
- `PATCH /api/v1/users/:id` - Partially update user
- `DELETE /api/v1/users/:id` - Delete user

### Products
- `GET /api/v1/products` - Get all products (public)
- `POST /api/v1/products` - Create product (admin only)
- `GET /api/v1/products/:id` - Get product by ID (public)
- `PUT /api/v1/products/:id` - Update product (admin only)
- `DELETE /api/v1/products/:id` - Delete product (admin only)

### Orders
- `GET /api/v1/orders` - Get orders (user's own or all for admin)
- `POST /api/v1/orders` - Create order (authenticated users)
- `GET /api/v1/orders/:id` - Get order by ID
- `PATCH /api/v1/orders/:id` - Update order status (admin only)

### Inventory
- `GET /api/v1/inventory` - Get inventory status (authenticated)
- `PATCH /api/v1/inventory/:productId` - Update inventory (admin only)

## 🛠️ Tech Stack

- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Authentication**: JWT (jsonwebtoken)
- **Password Hashing**: bcryptjs
- **Validation**: express-validator
- **Security**: Helmet, CORS, express-rate-limit
- **Logging**: Winston, Morgan
- **Database**: json-server (file-based)
- **Testing**: Jest, Supertest
- **Documentation**: OpenAPI 3.0

## 📦 Installation

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Quick Start

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd production-rest-api
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp env.example .env
   # Edit .env with your configuration
   ```

4. **Seed the database**
   ```bash
   npm run db:seed
   ```

5. **Start the server**
   ```bash
   npm start
   ```

The API will be available at `http://localhost:3000`

## 🔧 Development

### Available Scripts

```bash
# Start production server
npm start

# Start development server with nodemon
npm run dev

# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Start json-server for database
npm run db:start

# Seed database with sample data
npm run db:seed

# Lint code
npm run lint

# Fix linting issues
npm run lint:fix
```

### Environment Variables

Create a `.env` file based on `env.example`:

```env
NODE_ENV=development
PORT=3000
JWT_SECRET=your-super-secret-jwt-key
JWT_REFRESH_SECRET=your-super-secret-refresh-key
LOG_LEVEL=info
ALLOWED_ORIGINS=http://localhost:3000,http://localhost:3001
```

## 🐳 Docker Deployment

### Using Docker Compose (Recommended)

```bash
# Build and start services
docker-compose up -d

# Start with development profile (includes json-server)
docker-compose --profile dev up -d

# View logs
docker-compose logs -f api

# Stop services
docker-compose down
```

### Manual Docker Build

```bash
# Build image
docker build -t production-rest-api .

# Run container
docker run -p 3000:3000 -v $(pwd)/db.json:/app/db.json production-rest-api
```

## 🧪 Testing

### Run All Tests
```bash
npm test
```

### Run Tests with Coverage
```bash
npm run test:coverage
```

### Test Structure
- **Authentication Tests** (`tests/auth.test.js`) - Tests for register, login, logout, refresh
- **Protected Routes Tests** (`tests/protected-routes.test.js`) - Tests for authorization and access control

## 📊 API Flow Examples

### Complete User Journey

1. **Register a new user**
   ```bash
   curl -X POST http://localhost:3000/api/v1/auth/register \
     -H "Content-Type: application/json" \
     -d '{
       "email": "newuser@example.com",
       "password": "SecurePass123!",
       "firstName": "New",
       "lastName": "User"
     }'
   ```

2. **Login to get JWT token**
   ```bash
   curl -X POST http://localhost:3000/api/v1/auth/login \
     -H "Content-Type: application/json" \
     -d '{
       "email": "newuser@example.com",
       "password": "SecurePass123!"
     }'
   ```

3. **Browse products (public)**
   ```bash
   curl http://localhost:3000/api/v1/products
   ```

4. **Create an order (authenticated)**
   ```bash
   curl -X POST http://localhost:3000/api/v1/orders \
     -H "Authorization: Bearer YOUR_JWT_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{
       "productId": "product-uuid-here",
       "quantity": 2
     }'
   ```

### Admin Operations

1. **Create a new product**
   ```bash
   curl -X POST http://localhost:3000/api/v1/products \
     -H "Authorization: Bearer ADMIN_JWT_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{
       "name": "Premium Widget",
       "description": "High-quality premium widget",
       "price": 49.99,
       "category": "Electronics",
       "stockQuantity": 100
     }'
   ```

2. **Update inventory**
   ```bash
   curl -X PATCH http://localhost:3000/api/v1/inventory/PRODUCT_UUID \
     -H "Authorization: Bearer ADMIN_JWT_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{
       "stockQuantity": 95
     }'
   ```

## 🔐 Default Credentials

After seeding the database, you can use these default accounts:

- **Admin User**
  - Email: `admin@example.com`
  - Password: `Admin123!`

- **Regular User**
  - Email: `user@example.com`
  - Password: `User123!`

## 📚 API Documentation

The complete API specification is available in `openapi.yaml` and can be viewed using:

- **Swagger UI**: Import the YAML file into [Swagger Editor](https://editor.swagger.io/)
- **Postman**: Import the OpenAPI spec directly into Postman
- **Insomnia**: Import the OpenAPI spec for API testing

## 🏗️ Project Structure

```
production-rest-api/
├── src/
│   ├── middleware/          # Authentication, validation, error handling
│   ├── routes/             # API route handlers
│   ├── utils/              # Database utilities
│   └── server.js           # Main application file
├── tests/                  # Test files
├── scripts/                # Database seeding
├── logs/                   # Application logs
├── openapi.yaml            # API specification
├── package.json            # Dependencies and scripts
├── Dockerfile              # Docker configuration
├── docker-compose.yml      # Docker services
└── README.md               # This file
```

## 🔒 Security Features

- **JWT Authentication** with configurable expiration
- **Password Hashing** using bcrypt with salt rounds
- **Rate Limiting** to prevent abuse
- **Security Headers** via Helmet
- **CORS Protection** with configurable origins
- **Input Validation** and sanitization
- **Token Blacklisting** for logout functionality

## 📝 Logging

The application uses Winston for structured logging with:

- **Console logging** for development
- **File logging** for production (rotated logs)
- **Request logging** via Morgan
- **Error tracking** with stack traces
- **Audit logging** for user actions

## 🚨 Error Handling

Standardized error responses with:

- **HTTP Status Codes** following REST conventions
- **Error Messages** with detailed descriptions
- **Timestamps** for debugging
- **Request Context** including path and method
- **Stack Traces** in development mode

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Ensure all tests pass
6. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For issues and questions:

1. Check the existing issues
2. Review the API documentation
3. Check the test files for usage examples
4. Create a new issue with detailed information

## 🔄 Changelog

### v1.0.0
- Initial release with complete REST API
- JWT authentication system
- CRUD operations for all entities
- Comprehensive testing suite
- Docker support
- OpenAPI 3.0 specification
