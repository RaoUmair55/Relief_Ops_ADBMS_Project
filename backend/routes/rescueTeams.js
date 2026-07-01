const router = require('express').Router();
const pool   = require('../db');

// GET /api/rescue-teams?status=deployed
router.get('/', async (req, res) => {
  try {
    const { status } = req.query;
    const result = await pool.query(
      `SELECT * FROM team_deployment_view
       ${status ? 'WHERE status = $1' : ''}
       ORDER BY status, team_name`,
      status ? [status] : []
    );
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// GET /api/rescue-teams/:id
router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM team_deployment_view WHERE id = $1',
      [req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Team not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// POST /api/rescue-teams
router.post('/', async (req, res) => {
  const { name, leader_name, member_count, specialization, contact_number } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO rescue_team (name, leader_name, member_count, specialization, contact_number)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [name, leader_name, member_count, specialization, contact_number]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PATCH /api/rescue-teams/:id/deploy — assign to camp, mark deployed
// ADBMS: UPDATE triggers the rescue_team audit trigger
router.patch('/:id/deploy', async (req, res) => {
  const { camp_id } = req.body;
  try {
    const result = await pool.query(
      `UPDATE rescue_team
       SET status = 'deployed', assigned_camp_id = $1, deployed_at = NOW()
       WHERE id = $2 RETURNING *`,
      [camp_id, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Team not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// PATCH /api/rescue-teams/:id/recall
router.patch('/:id/recall', async (req, res) => {
  try {
    const result = await pool.query(
      `UPDATE rescue_team
       SET status = 'returning', assigned_camp_id = NULL
       WHERE id = $1 RETURNING *`,
      [req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Team not found' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
