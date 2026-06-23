const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL})

const CATEGORIES = ['Electronics', 'Clothing', 'Home & Kitchen', 'Books', 'Sports', 'Beauty'];
const ADJECTIVES = ['Premium', 'Wireless', 'Ultra', 'Eco-Friendly', 'Smart', 'Ergonomic'];
const NOUNS = ['Gadget', 'Backpack', 'Blender', 'Notebook', 'Mat', 'Serum'];

function generateBatch(batchSize, startId) {
  const rows = [];
  const now = new Date();

  for (let i = 0; i < batchSize; i++) {
    const name = `${ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)]} ${NOUNS[Math.floor(Math.random() * NOUNS.length)]}`;
    const category = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
    const price = parseFloat((Math.random() * 500 + 5).toFixed(2));
    
    // Stagger timestamps slightly backward so they aren't all identical
    const createdAt = new Date(now.getTime() - (startId + i) * 1000).toISOString();
    
    rows.push(`('${name}', '${category}', ${price}, '${createdAt}', '${createdAt}')`);
  }
  return rows;
}

async function seedDatabase() {
  const totalRecords = 200000;
  const batchSize = 10000;
  
  console.log(`Starting seed of ${totalRecords} products...`);
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    await client.query('TRUNCATE TABLE products RESTART IDENTITY;');

    for (let i = 0; i < totalRecords; i += batchSize) {
      const rows = generateBatch(batchSize, i);
      const query = `
        INSERT INTO products (name, category, price, created_at, updated_at)
        VALUES ${rows.join(',')}
      `;
      await client.query(query);
      console.log(`Inserted ${i + batchSize} / ${totalRecords} rows`);
    }

    await client.query('COMMIT');
    console.log('Seeding completed successfully!');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Seeding failed:', error);
  } finally {
    client.release();
    await pool.end();
  }
}

seedDatabase();