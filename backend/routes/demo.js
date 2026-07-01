const router = require('express').Router();
const pool   = require('../db');

// ============================================================
//  POST /api/demo/deadlock
//  ADBMS Showstopper: Demonstrates PostgreSQL deadlock detection
//
//  Scenario:
//    Transaction A: locks inventory(camp=1,res=1), then tries inventory(camp=1,res=2)
//    Transaction B: locks inventory(camp=1,res=2), then tries inventory(camp=1,res=1)
//    PostgreSQL detects the cycle → kills one TX → ERROR 40P01 deadlock detected
// ============================================================
router.post('/deadlock', async (_req, res) => {
  const log = [];
  let clientA, clientB;

  try {
    clientA = await pool.connect();
    clientB = await pool.connect();

    log.push({ step: 1, msg: 'Transaction A: BEGIN' });
    await clientA.query('BEGIN');

    log.push({ step: 2, msg: 'Transaction B: BEGIN' });
    await clientB.query('BEGIN');

    // TX A locks row 1
    log.push({ step: 3, msg: 'TX A: SELECT ... FOR UPDATE on inventory(camp=1, res=1)' });
    await clientA.query(
      'SELECT * FROM inventory WHERE camp_id=1 AND resource_id=1 FOR UPDATE'
    );

    // TX B locks row 2
    log.push({ step: 4, msg: 'TX B: SELECT ... FOR UPDATE on inventory(camp=1, res=2)' });
    await clientB.query(
      'SELECT * FROM inventory WHERE camp_id=1 AND resource_id=2 FOR UPDATE'
    );

    log.push({ step: 5, msg: 'TX A: trying to lock row 2 (BLOCKED by TX B)...' });
    log.push({ step: 6, msg: 'TX B: trying to lock row 1 (BLOCKED by TX A)...' });
    log.push({ step: 7, msg: 'PostgreSQL deadlock detector running...' });

    // Fire both conflicting locks simultaneously → deadlock
    const [resultA, resultB] = await Promise.allSettled([
      clientA.query(
        'SELECT * FROM inventory WHERE camp_id=1 AND resource_id=2 FOR UPDATE'
      ),
      clientB.query(
        'SELECT * FROM inventory WHERE camp_id=1 AND resource_id=1 FOR UPDATE'
      ),
    ]);

    let deadlockCaught = false;
    for (const r of [resultA, resultB]) {
      if (r.status === 'rejected' && r.reason.code === '40P01') {
        deadlockCaught = true;
        log.push({
          step: 8,
          msg: '🔴 DEADLOCK DETECTED by PostgreSQL!',
          error: r.reason.message,
          sqlstate: r.reason.code,
        });
      }
    }

    await clientA.query('ROLLBACK').catch(() => {});
    await clientB.query('ROLLBACK').catch(() => {});

    log.push({ step: 9, msg: 'Both transactions rolled back safely.' });

    res.json({
      title: 'Deadlock Demo Result',
      deadlock_detected: deadlockCaught,
      sqlstate: '40P01',
      steps: log,
      explanation:
        'TX A held lock on row 1 and waited for row 2. ' +
        'TX B held lock on row 2 and waited for row 1. ' +
        'PostgreSQL detected the circular wait and killed one transaction with ERROR 40P01.',
    });
  } catch (err) {
    log.push({ msg: 'Unexpected error: ' + err.message });
    if (clientA) await clientA.query('ROLLBACK').catch(() => {});
    if (clientB) await clientB.query('ROLLBACK').catch(() => {});
    res.status(500).json({ error: err.message, steps: log });
  } finally {
    if (clientA) clientA.release();
    if (clientB) clientB.release();
  }
});

// GET /api/demo/window-functions
// Shows RANK() and SUM() OVER (PARTITION BY) from the view
router.get('/window-functions', async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT camp_name, resource_name, quantity,
              resource_rank, camp_total_stock, occupancy_pct
       FROM camp_resource_summary
       WHERE camp_id IN (1,2,5)
       ORDER BY camp_id, resource_rank`
    );
    res.json({
      description: 'RANK() OVER (PARTITION BY camp_id ORDER BY quantity DESC) + SUM() OVER (PARTITION BY camp_id)',
      rows: result.rows,
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/demo/jsonb — query JSONB using -> and @> operators
router.get('/jsonb', async (_req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        id,
        name,
        metadata -> 'coordinates'          AS coordinates,
        metadata -> 'affected_area_km2'    AS affected_area_km2,
        metadata -> 'agencies'             AS agencies,
        metadata -> 'weather'              AS weather,
        jsonb_array_length(metadata->'agencies') AS agency_count
      FROM disaster
      WHERE metadata ? 'agencies'
      ORDER BY id
    `);
    res.json({
      description: "JSONB operators demo: -> (field access), ? (key exists), jsonb_array_length()",
      rows: result.rows,
    });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
