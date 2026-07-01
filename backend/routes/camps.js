const router = require('express').Router();
const pool   = require('../db');

// GET /api/camps?disaster_id=1
router.get('/', async (req, res) => {
  try {
    const { disaster_id } = req.query;
    const result = await pool.query(
      `SELECT c.*,
              d.name AS disaster_name, d.severity AS disaster_severity,
              get_camp_capacity_pct(c.id) AS occupancy_pct,
              COUNT(rt.id) AS team_count
       FROM camp c
       JOIN disaster d ON d.id = c.disaster_id
       LEFT JOIN rescue_team rt ON rt.assigned_camp_id = c.id
       ${disaster_id ? 'WHERE c.disaster_id = $1' : ''}
       GROUP BY c.id, d.name, d.severity
       ORDER BY c.established_at DESC`,
      disaster_id ? [disaster_id] : []
    );
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/camps/:id
router.get('/:id', async (req, res) => {
  try {
    const [campRes, invRes] = await Promise.all([
      pool.query(
        `SELECT c.*, d.name AS disaster_name, get_camp_capacity_pct(c.id) AS occupancy_pct
         FROM camp c JOIN disaster d ON d.id = c.disaster_id WHERE c.id = $1`,
        [req.params.id]
      ),
      pool.query(
        `SELECT r.id, r.name, r.category, i.quantity, i.last_updated
         FROM inventory i JOIN resource r ON r.id = i.resource_id
         WHERE i.camp_id = $1 ORDER BY r.category, r.name`,
        [req.params.id]
      )
    ]);
    if (!campRes.rows.length) return res.status(404).json({ error: 'Camp not found' });
    res.json({ ...campRes.rows[0], inventory: invRes.rows });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/camps
router.post('/', async (req, res) => {
  const { disaster_id, name, location, capacity, contact_number } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO camp (disaster_id, name, location, capacity, contact_number)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [disaster_id, name, location, capacity, contact_number]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PATCH /api/camps/:id/occupancy
router.patch('/:id/occupancy', async (req, res) => {
  const { current_occupancy } = req.body;
  try {
    const result = await pool.query(
      `UPDATE camp SET current_occupancy = $1 WHERE id = $2 RETURNING *, get_camp_capacity_pct(id) AS occupancy_pct`,
      [current_occupancy, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Camp not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/camps/summary/window — demonstrates window functions
router.get('/summary/window', async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT camp_id, camp_name, disaster_name, resource_name, category,
              quantity, resource_rank, camp_total_stock, occupancy_pct
       FROM camp_resource_summary
       ORDER BY camp_id, resource_rank`
    );
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
