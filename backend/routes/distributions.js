const router = require('express').Router();
const pool   = require('../db');

// GET /api/distributions
router.get('/', async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM distribution_summary LIMIT 50`
    );
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/distributions — calls distribute_aid() stored procedure
// ADBMS: Full ACID transaction — BEGIN, lock row, check stock, INSERT, trigger fires, COMMIT
//        or ROLLBACK with error message on insufficient stock
router.post('/', async (req, res) => {
  const { camp_id, resource_id, quantity, distributed_by, vehicle_id, notes } = req.body;

  if (!camp_id || !resource_id || !quantity || !distributed_by) {
    return res.status(400).json({
      error: 'camp_id, resource_id, quantity, distributed_by are required'
    });
  }

  try {
    // CALL the stored procedure (which uses BEGIN/COMMIT internally via plpgsql)
    await pool.query(
      'CALL distribute_aid($1, $2, $3, $4, $5, $6)',
      [camp_id, resource_id, quantity, distributed_by, vehicle_id || null, notes || null]
    );

    // Return latest inventory state after distribution
    const inv = await pool.query(
      `SELECT i.quantity AS remaining_stock, r.name AS resource_name, c.name AS camp_name
       FROM inventory i
       JOIN resource r ON r.id = i.resource_id
       JOIN camp c ON c.id = i.camp_id
       WHERE i.camp_id = $1 AND i.resource_id = $2`,
      [camp_id, resource_id]
    );

    res.status(201).json({
      message: 'Aid distributed successfully (transaction committed)',
      distributed_quantity: quantity,
      inventory_after: inv.rows[0],
    });
  } catch (err) {
    // PostgreSQL will rollback; we return the error (e.g. insufficient stock)
    res.status(400).json({
      error: err.message,
      transaction_status: 'ROLLED BACK',
    });
  }
});

module.exports = router;
