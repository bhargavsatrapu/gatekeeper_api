const fs = require('fs').promises;
const path = require('path');

let db = null;
let dbPath = null;

// Initialize database connection
const initDb = async () => {
  try {
    dbPath = path.join(__dirname, '../../db.json');
    
    // Check if db.json exists, if not create it with initial structure
    try {
      await fs.access(dbPath);
    } catch (error) {
      // Create initial database structure
      const initialDb = {
        users: [],
        products: [],
        orders: [],
        blacklistedTokens: []
      };
      
      await fs.writeFile(dbPath, JSON.stringify(initialDb, null, 2));
    }
    
    // Read database
    const data = await fs.readFile(dbPath, 'utf8');
    db = JSON.parse(data);
    
    return db;
  } catch (error) {
    console.error('Database initialization error:', error);
    throw error;
  }
};

// Get database instance
const getDb = () => {
  if (!db) {
    throw new Error('Database not initialized. Call initDb() first.');
  }
  return {
    get: (collection) => ({
      find: (query) => ({
        value: () => {
          if (Object.keys(query).length === 0) {
            return db[collection] || [];
          }
          return db[collection]?.filter(item => 
            Object.entries(query).every(([key, value]) => item[key] === value)
          ) || [];
        }
      }),
      findOne: (query) => ({
        value: () => {
          if (Object.keys(query).length === 0) {
            return null;
          }
          const list = db[collection] || [];
          for (const item of list) {
            let isMatch = true;
            for (const [key, value] of Object.entries(query)) {
              if (item[key] !== value) {
                isMatch = false;
                break;
              }
            }
            if (isMatch) return item;
          }
          return null;
        }
      }),
      findById: (id) => ({
        value: () => db[collection]?.find(item => item.id === id) || null
      }),
      push: async (item) => {
        if (!db[collection]) {
          db[collection] = [];
        }
        db[collection].push(item);
        await saveDb();
        return item;
      },
      update: async (id, updates) => {
        const index = db[collection]?.findIndex(item => item.id === id);
        if (index !== -1) {
          db[collection][index] = { ...db[collection][index], ...updates, updatedAt: new Date().toISOString() };
          await saveDb();
          return db[collection][index];
        }
        return null;
      },
      remove: async (id) => {
        const index = db[collection]?.findIndex(item => item.id === id);
        if (index !== -1) {
          const removed = db[collection].splice(index, 1)[0];
          await saveDb();
          return removed;
        }
        return null;
      },
      filter: (predicate) => ({
        value: () => db[collection]?.filter(predicate) || []
      }),
      sortBy: (key) => ({
        value: () => [...(db[collection] || [])].sort((a, b) => a[key] > b[key] ? 1 : -1)
      }),
      take: (count) => ({
        value: () => (db[collection] || []).slice(0, count)
      }),
      size: () => ({
        value: () => (db[collection] || []).length
      })
    }),
    set: (collection, value) => {
      db[collection] = value;
      return saveDb();
    }
  };
};

// Save database to file
const saveDb = async () => {
  try {
    await fs.writeFile(dbPath, JSON.stringify(db, null, 2));
  } catch (error) {
    console.error('Error saving database:', error);
    throw error;
  }
};

// Helper function to generate pagination info
const getPaginationInfo = (items, page, limit) => {
  const total = items.length;
  const totalPages = Math.ceil(total / limit);
  const startIndex = (page - 1) * limit;
  const endIndex = startIndex + limit;
  const paginatedItems = items.slice(startIndex, endIndex);
  
  return {
    items: paginatedItems,
    pagination: {
      page,
      limit,
      total,
      totalPages
    }
  };
};

// Helper function to filter products
const filterProducts = (products, filters) => {
  let filtered = [...products];
  
  if (filters.category) {
    filtered = filtered.filter(product => 
      product.category.toLowerCase().includes(filters.category.toLowerCase())
    );
  }
  
  if (filters.minPrice !== undefined) {
    filtered = filtered.filter(product => product.price >= filters.minPrice);
  }
  
  if (filters.maxPrice !== undefined) {
    filtered = filtered.filter(product => product.price <= filters.maxPrice);
  }
  
  return filtered;
};

// Helper function to filter orders
const filterOrders = (orders, filters, userId = null) => {
  let filtered = [...orders];
  
  // If user is not admin, only show their orders
  if (userId) {
    filtered = filtered.filter(order => order.userId === userId);
  }
  
  if (filters.status) {
    filtered = filtered.filter(order => order.status === filters.status);
  }
  
  return filtered;
};

module.exports = {
  initDb,
  getDb,
  saveDb,
  getPaginationInfo,
  filterProducts,
  filterOrders
};
