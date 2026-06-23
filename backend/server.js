const express = require('express');
const { Pool } = require('pg');
require('dotenv').config();

const app = express();
app.use(require('cors')())  
app.use(express.json());
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Helper to encode cursor to Base64
function encodeCursor(updatedAt, id) {
  return Buffer.from(`${updatedAt.toISOString()}|${id}`).toString('base64');
}

// Helper to decode cursor from Base64
function decodeCursor(cursorString) {
  if (!cursorString) return null;
  const decoded = Buffer.from(cursorString, 'base64').toString('utf8');
  const [updatedAt, id] = decoded.split('|');
  return { updatedAt, id: parseInt(id, 10) };
}

// Paginated Products API Route
app.get('/api/products', async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 50, 100); // Cap limit at 100
    const { category, cursor } = req.query;
    
    const decoded = decodeCursor(cursor);
    
    let queryText = `SELECT id, name, category, price, updated_at FROM products`;
    const queryParams = [];
    const whereConditions = [];

    // 1. Handle Category Filtering
    if (category) {
      queryParams.push(category);
      whereConditions.push(`category = $${queryParams.length}`);
    }

    // 2. Handle Cursor Pagination (Keyset / Tuple Comparison)
    if (decoded) {
      queryParams.push(decoded.updatedAt, decoded.id);
      // Row-value constructor syntax: (updated_at, id) < (cursor_updated_at, cursor_id)
      whereConditions.push(`(updated_at, id) < ($${queryParams.length - 1}, $${queryParams.length})`);
    }

    if (whereConditions.length > 0) {
      queryText += ` WHERE ${whereConditions.join(' AND ')}`;
    }

    // 3. Strictly enforce deterministic sort order (Matching the index)
    queryText += ` ORDER BY updated_at DESC, id DESC LIMIT $${queryParams.push(limit)}`;

    const result = await pool.query(queryText, queryParams);
    const items = result.rows;

    // 4. Generate the next cursor if there are potentially more results
    let nextCursor = null;
    if (items.length === limit) {
      const lastItem = items[items.length - 1];
      nextCursor = encodeCursor(lastItem.updated_at, lastItem.id);
    }

    return res.json({
      data: items,
      meta: {
        limit,
        count: items.length,
        next_cursor: nextCursor,
      },
    });
  } catch (error) {
    console.error('API Error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});