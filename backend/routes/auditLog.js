const router = require('express').Router();
const pool   = require('../db');

// GET /api/audit-log?table=aid_distribution&limit=50
router.get('/', async (req, res) => {
  try {
    const { table, limit = 30 } = req.query;
    const result = await pool.query(
      `SELECT * FROM audit_log
       ${table ? 'WHERE table_name = $1' : ''}
       ORDER BY changed_at DESC
       LIMIT ${parseInt(limit)}`,
      table ? [table] : []
    );
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
