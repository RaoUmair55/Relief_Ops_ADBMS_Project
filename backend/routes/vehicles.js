const router = require('express').Router();
const pool   = require('../db');

// GET /api/vehicles?status=available
router.get('/', async (req, res) => {
  try {
    const { status, type } = req.query;
    const conditions = [];
    const values     = [];
    let i = 1;
    if (status) { conditions.push(`v.status = $${i++}`); values.push(status); }
    if (type)   { conditions.push(`v.type = $${i++}`);   values.push(type);   }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await pool.query(
      `SELECT v.*, c.name AS camp_name, c.location AS camp_location
       FROM vehicle v
       LEFT JOIN camp c ON c.id = v.assigned_camp_id
       ${where}
       ORDER BY v.status, v.type`,
      values
    );
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/vehicles/dispatch — calls dispatch_vehicle stored procedure
// ADBMS: Stored Procedure call via CALL statement
router.post('/dispatch', async (req, res) => {
  const { vehicle_id, camp_id, driver_name } = req.body;
  if (!vehicle_id || !camp_id) {
    return res.status(400).json({ error: 'vehicle_id and camp_id are required' });
  }
  try {
    await pool.query(
      'CALL dispatch_vehicle($1, $2, $3)',
      [vehicle_id, camp_id, driver_name || null]
    );
    const updated = await pool.query(
      `SELECT v.*, c.name AS camp_name FROM vehicle v
       LEFT JOIN camp c ON c.id = v.assigned_camp_id WHERE v.id = $1`,
      [vehicle_id]
    );
    res.json({ message: 'Vehicle dispatched successfully', vehicle: updated.rows[0] });
  } catch (err) { res.status(400).json({ error: err.message }); }
});

// PATCH /api/vehicles/:id/return
router.patch('/:id/return', async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE vehicle SET status = 'available', assigned_camp_id = NULL
       WHERE id = $1 RETURNING *`,
      [req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Vehicle not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/vehicles — add vehicle
router.post('/', async (req, res) => {
  const { registration, type, capacity_kg, driver_name } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO vehicle (registration, type, capacity_kg, driver_name)
       VALUES ($1,$2,$3,$4) RETURNING *`,
      [registration, type, capacity_kg, driver_name]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
