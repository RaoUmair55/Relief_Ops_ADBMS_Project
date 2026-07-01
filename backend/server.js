const express = require('express');
const cors    = require('cors');
require('dotenv').config();

const app = express();

// ── Middleware ────────────────────────────────────────────────
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

// ── Request logger ───────────────────────────────────────────
app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// ── Routes ───────────────────────────────────────────────────
app.use('/api/dashboard',     require('./routes/dashboard'));
app.use('/api/disasters',     require('./routes/disasters'));
app.use('/api/camps',         require('./routes/camps'));
app.use('/api/resources',     require('./routes/resources'));
app.use('/api/rescue-teams',  require('./routes/rescueTeams'));
app.use('/api/vehicles',      require('./routes/vehicles'));
app.use('/api/distributions', require('./routes/distributions'));
app.use('/api/audit-log',     require('./routes/auditLog'));
app.use('/api/demo',          require('./routes/demo'));

// ── Health check ─────────────────────────────────────────────
app.get('/api/health', async (_req, res) => {
  const pool = require('./db');
  try {
    const result = await pool.query('SELECT NOW() AS server_time, version() AS pg_version');
    res.json({ status: 'ok', db: result.rows[0] });
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
});

// ── Global error handler ─────────────────────────────────────
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err.message);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`\n🚀 ReliefOps API running at http://localhost:${PORT}`);
  console.log(`   Health: http://localhost:${PORT}/api/health\n`);
});
