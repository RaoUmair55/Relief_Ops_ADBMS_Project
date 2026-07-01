const router = require('express').Router();
const pool   = require('../db');

// GET /api/resources?category=medicine
router.get('/', async (req, res) => {
  try {
    const { category } = req.query;
    const result = await pool.query(
      `SELECT r.*,
              COALESCE(SUM(i.quantity), 0) AS stock_in_camps
       FROM resource r
       LEFT JOIN inventory i ON i.resource_id = r.id
       ${category ? 'WHERE r.category = $1' : ''}
       GROUP BY r.id
       ORDER BY r.category, r.name`,
      category ? [category] : []
    );
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/resources/:id
router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.*,
              json_agg(json_build_object(
                'camp_id', i.camp_id, 'camp_name', c.name,
                'quantity', i.quantity, 'last_updated', i.last_updated
              )) AS distribution_by_camp
       FROM resource r
       LEFT JOIN inventory i ON i.resource_id = r.id
       LEFT JOIN camp c ON c.id = i.camp_id
       WHERE r.id = $1
       GROUP BY r.id`,
      [req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Resource not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/resources
router.post('/', async (req, res) => {
  const { name, category, total_quantity, specs } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO resource (name, category, total_quantity, specs)
       VALUES ($1,$2,$3,$4) RETURNING *`,
      [name, category, total_quantity || 0, JSON.stringify(specs || {})]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/resources/search/specs?key=temperature_sensitive&value=false
// ADBMS demo: JSONB query on resource specs
router.get('/search/specs', async (req, res) => {
  const { key, value } = req.query;
  if (!key || !value) return res.status(400).json({ error: 'key and value required' });
  try {
    // Convert string 'true'/'false' to boolean for JSON
    let parsedValue;
    if (value === 'true')  parsedValue = true;
    else if (value === 'false') parsedValue = false;
    else if (!isNaN(Number(value))) parsedValue = Number(value);
    else parsedValue = value;

    const jsonQuery = JSON.stringify({ [key]: parsedValue });
    const result = await pool.query(
      `SELECT id, name, category, specs, total_quantity
       FROM resource WHERE specs @> $1::jsonb`,
      [jsonQuery]
    );
    res.json({ query: jsonQuery, results: result.rows });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
