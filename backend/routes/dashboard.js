const router = require('express').Router();
const pool   = require('../db');

// GET /api/dashboard — aggregated stats for the React dashboard
router.get('/', async (_req, res) => {
  try {
    const [stats, recentDist, activeDis] = await Promise.all([
      pool.query('SELECT * FROM dashboard_summary'),
      pool.query(`
        SELECT ds.camp_name, ds.resource_name, ds.quantity, ds.distributed_by, ds.distributed_at
        FROM distribution_summary ds
        LIMIT 10
      `),
      pool.query(`
        SELECT id, name, type, severity, location, affected_people,
               camp_count, team_count, total_displaced
        FROM disaster_status_view
        WHERE status = 'active'
        ORDER BY severity DESC, started_at DESC
      `)
    ]);

    res.json({
      stats:           stats.rows[0],
      recentActivity:  recentDist.rows,
      activeDisasters: activeDis.rows,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
