const fs = require('fs').promises;
const path = require('path');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const seedDatabase = async () => {
  try {
    const dbPath = path.join(__dirname, '../db.json');
    
    // Sample users
    const saltRounds = 12;
    const adminPassword = await bcrypt.hash('Admin123!', saltRounds);
    const userPassword = await bcrypt.hash('User123!', saltRounds);
    
    const users = [
      {
        id: uuidv4(),
        email: 'admin@example.com',
        password: adminPassword,
        firstName: 'Admin',
        lastName: 'User',
        role: 'admin',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: uuidv4(),
        email: 'user@example.com',
        password: userPassword,
        firstName: 'Regular',
        lastName: 'User',
        role: 'user',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: uuidv4(),
        email: 'john.doe@example.com',
        password: userPassword,
        firstName: 'John',
        lastName: 'Doe',
        role: 'user',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ];
    
    // Sample products
    const products = [
      {
        id: uuidv4(),
        name: 'Wireless Bluetooth Headphones',
        description: 'High-quality wireless headphones with noise cancellation, long battery life, and premium sound quality. Perfect for music lovers and professionals.',
        price: 99.99,
        category: 'Electronics',
        stockQuantity: 50,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: uuidv4(),
        name: 'Smart Fitness Watch',
        description: 'Advanced fitness tracker with heart rate monitoring, GPS, sleep tracking, and 7-day battery life. Compatible with iOS and Android.',
        price: 199.99,
        category: 'Electronics',
        stockQuantity: 30,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: uuidv4(),
        name: 'Organic Cotton T-Shirt',
        description: 'Comfortable and eco-friendly cotton t-shirt made from 100% organic materials. Available in multiple colors and sizes.',
        price: 24.99,
        category: 'Clothing',
        stockQuantity: 100,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: uuidv4(),
        name: 'Stainless Steel Water Bottle',
        description: 'Durable 32oz insulated water bottle that keeps drinks cold for 24 hours or hot for 12 hours. BPA-free and eco-friendly.',
        price: 34.99,
        category: 'Home & Garden',
        stockQuantity: 75,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: uuidv4(),
        name: 'Professional Chef Knife Set',
        description: 'Complete set of 8 professional-grade chef knives with wooden storage block. Made from high-carbon steel for durability and sharpness.',
        price: 149.99,
        category: 'Kitchen',
        stockQuantity: 25,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: uuidv4(),
        name: 'Yoga Mat Premium',
        description: 'Non-slip yoga mat made from eco-friendly materials. Perfect thickness for comfort and stability during practice.',
        price: 39.99,
        category: 'Sports',
        stockQuantity: 60,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ];
    
    // Sample orders (will be created after products)
    const orders = [];
    
    // Create some sample orders
    if (products.length >= 2 && users.length >= 2) {
      const user = users[1]; // Regular user
      const product1 = products[0]; // Headphones
      const product2 = products[1]; // Smart Watch
      
      orders.push(
        {
          id: uuidv4(),
          userId: user.id,
          productId: product1.id,
          quantity: 2,
          totalPrice: product1.price * 2,
          status: 'confirmed',
          createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days ago
          updatedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
        },
        {
          id: uuidv4(),
          userId: user.id,
          productId: product2.id,
          quantity: 1,
          totalPrice: product2.price,
          status: 'shipped',
          createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 days ago
          updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
        }
      );
      
      // Update product stock for existing orders
      await updateProductStock(products, orders);
    }
    
    // Blacklisted tokens (empty initially)
    const blacklistedTokens = [];
    
    // Create database structure
    const database = {
      users,
      products,
      orders,
      blacklistedTokens
    };
    
    // Write to file
    await fs.writeFile(dbPath, JSON.stringify(database, null, 2));
    
    console.log('✅ Database seeded successfully!');
    console.log(`📊 Created ${users.length} users`);
    console.log(`📦 Created ${products.length} products`);
    console.log(`📋 Created ${orders.length} orders`);
    console.log('\n🔑 Default credentials:');
    console.log('Admin: admin@example.com / Admin123!');
    console.log('User: user@example.com / User123!');
    console.log('\n🚀 You can now start the server with: npm start');
    
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
};

// Helper function to update product stock based on orders
const updateProductStock = async (products, orders) => {
  orders.forEach(order => {
    const product = products.find(p => p.id === order.productId);
    if (product) {
      product.stockQuantity = Math.max(0, product.stockQuantity - order.quantity);
    }
  });
};

// Run seeding if this file is executed directly
if (require.main === module) {
  seedDatabase();
}

module.exports = { seedDatabase };
