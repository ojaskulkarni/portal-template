// Portal Template API — PayLedger pattern (Node/Express + PostgreSQL)
// Deploy as its own Web App on the existing Azure Linux B1 plan
// (plan-linux-b1, resource group tripagent-rg) — no extra plan cost.
// Env vars (UNDERSCORES only): DATABASE_URL, PORTAL_USER, PORTAL_PASS
import express from 'express';
const app = express();
app.use(express.json());

const requireLogin = (req, res, next) => {
  // Same session/login gate as PayLedger server; wire to PORTAL_USER/PORTAL_PASS.
  if (req.session?.user) return next();
  return res.status(401).json({ error: 'Login required' });
};

app.get('/api/health', async (_req, res) => {
  // TODO: replace with a real `SELECT 1` against DATABASE_URL (pg Pool).
  res.json({ ok: true, db: true });
});

// Public: counters / stats (counts are NOT displayed on the page)
app.get('/api/stats', (_req, res) => res.json({ visits: 0 }));
app.post('/api/visit', (_req, res) => res.json({ ok: true }));

// Login-gated: portal data + audited actions (PayLedger shape)
app.get('/api/dev/snapshot', requireLogin, (_req, res) => res.json({}));
app.post('/api/actions/:verb', requireLogin, (_req, res) => res.json({ ok: true }));

const port = process.env.PORT || 8080;
app.listen(port, () => console.log(`portal-api listening on ${port}`));
