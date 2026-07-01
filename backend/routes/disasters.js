const router = require('express').Router();
const pool   = require('../db');

// GET /api/disasters?severity=critical&status=active
router.get('/', async (req, res) => {
  try {
    const { severity, status, type } = req.query;
    const conditions = [];
    const values     = [];
    let i = 1;

    if (severity) { conditions.push(`severity = $${i++}`); values.push(severity); }
    if (status)   { conditions.push(`status = $${i++}`);   values.push(status);   }
    if (type)     { conditions.push(`type = $${i++}`);     values.push(type);     }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await pool.query(
      `SELECT * FROM disaster_status_view ${where} ORDER BY started_at DESC`,
      values
    );
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/disasters/:id
router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM disaster_status_view WHERE id = $1',
      [req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Disaster not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/disasters — Create new disaster
router.post('/', async (req, res) => {
  const { name, type, severity, location, affected_people, metadata } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO disaster (name, type, severity, location, affected_people, metadata)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [name, type, severity, location, affected_people || 0, JSON.stringify(metadata || {})]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PATCH /api/disasters/:id
router.patch('/:id', async (req, res) => {
  const { severity, status, affected_people, metadata } = req.body;
  try {
    const result = await pool.query(
      `UPDATE disaster
       SET severity        = COALESCE($1, severity),
           status          = COALESCE($2, status),
           affected_people = COALESCE($3, affected_people),
           metadata        = COALESCE($4::jsonb, metadata),
           ended_at        = CASE WHEN $2 = 'resolved' THEN NOW() ELSE ended_at END
       WHERE id = $5 RETURNING *`,
      [severity, status, affected_people, metadata ? JSON.stringify(metadata) : null, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Disaster not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/disasters/search/json?key=agencies&value=WFP
// ADBMS demo: JSONB containment query using @> operator
router.get('/search/json', async (req, res) => {
  const { key, value } = req.query;
  if (!key || !value) return res.status(400).json({ error: 'key and value required' });
  try {
    const jsonQuery = JSON.stringify({ [key]: value });
    const result = await pool.query(
      `SELECT id, name, type, severity, location, metadata
       FROM disaster
       WHERE metadata @> $1::jsonb`,
      [jsonQuery]
    );
    res.json({ query: jsonQuery, results: result.rows });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
