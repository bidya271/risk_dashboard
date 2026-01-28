// backend/case-server-better-sqlite.js
const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

// Initialize SQLite database
const dbPath = path.join(__dirname, 'cases.db');
const db = new Database(dbPath);

// Create tables if they don't exist
db.exec(`
  CREATE TABLE IF NOT EXISTS cases (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    case_type TEXT NOT NULL,
    priority TEXT DEFAULT 'Medium',
    status TEXT DEFAULT 'Open',
    threshold_breached TEXT,
    current_value REAL,
    threshold_value REAL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    assigned_to TEXT,
    notes TEXT
  );

  CREATE TABLE IF NOT EXISTS case_actions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    case_id INTEGER,
    action_type TEXT NOT NULL,
    action_details TEXT,
    performed_by TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (case_id) REFERENCES cases (id)
  );

  CREATE TABLE IF NOT EXISTS customer_metrics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id TEXT NOT NULL,
    tpv REAL,
    chargeback_rate REAL,
    refund_rate REAL,
    risk_score INTEGER,
    last_updated DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

console.log('✅ Database initialized with better-sqlite3');

// API Endpoints

// Get all cases with filters
app.get('/api/cases', (req, res) => {
  const { status, priority, case_type } = req.query;
  
  let query = `
    SELECT c.*, cm.tpv, cm.chargeback_rate, cm.refund_rate, cm.risk_score
    FROM cases c
    LEFT JOIN customer_metrics cm ON c.customer_id = cm.customer_id
    WHERE 1=1
  `;
  const params = [];

  if (status && status !== 'All') {
    query += ' AND c.status = ?';
    params.push(status);
  }
  if (priority && priority !== 'All') {
    query += ' AND c.priority = ?';
    params.push(priority);
  }
  if (case_type && case_type !== 'All') {
    query += ' AND c.case_type = ?';
    params.push(case_type);
  }

  query += ' ORDER BY c.created_at DESC';

  try {
    const stmt = db.prepare(query);
    const rows = stmt.all(params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get specific case with actions
app.get('/api/cases/:id', (req, res) => {
  const caseId = req.params.id;
  
  try {
    const caseStmt = db.prepare(`
      SELECT c.*, cm.tpv, cm.chargeback_rate, cm.refund_rate, cm.risk_score
      FROM cases c
      LEFT JOIN customer_metrics cm ON c.customer_id = cm.customer_id
      WHERE c.id = ?
    `);
    const caseRow = caseStmt.get(caseId);

    if (!caseRow) {
      res.status(404).json({ error: 'Case not found' });
      return;
    }

    // Get case actions
    const actionsStmt = db.prepare('SELECT * FROM case_actions WHERE case_id = ? ORDER BY created_at DESC');
    const actions = actionsStmt.all(caseId);
    
    res.json({
      ...caseRow,
      actions: actions
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create new case
app.post('/api/cases', (req, res) => {
  const {
    customer_id,
    customer_name,
    case_type,
    priority = 'Medium',
    threshold_breached,
    current_value,
    threshold_value,
    notes
  } = req.body;

  const stmt = db.prepare(`
    INSERT INTO cases (customer_id, customer_name, case_type, priority, threshold_breached, current_value, threshold_value, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  try {
    const result = stmt.run(customer_id, customer_name, case_type, priority, threshold_breached, current_value, threshold_value, notes);
    res.json({ id: result.lastInsertRowid, message: 'Case created successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update case
app.put('/api/cases/:id', (req, res) => {
  const caseId = req.params.id;
  const { status, priority, assigned_to, notes } = req.body;

  const stmt = db.prepare(`
    UPDATE cases 
    SET status = ?, priority = ?, assigned_to = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `);

  try {
    stmt.run(status, priority, assigned_to, notes, caseId);
    res.json({ message: 'Case updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add case action
app.post('/api/cases/:id/actions', (req, res) => {
  const caseId = req.params.id;
  const { action_type, action_details, performed_by } = req.body;

  const stmt = db.prepare(`
    INSERT INTO case_actions (case_id, action_type, action_details, performed_by)
    VALUES (?, ?, ?, ?)
  `);

  try {
    const result = stmt.run(caseId, action_type, action_details, performed_by);
    res.json({ id: result.lastInsertRowid, message: 'Action added successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Dashboard summary
app.get('/api/dashboard/summary', (req, res) => {
  try {
    const totalCases = db.prepare('SELECT COUNT(*) as count FROM cases').get();
    const openCases = db.prepare('SELECT COUNT(*) as count FROM cases WHERE status = "Open"').get();
    const highPriority = db.prepare('SELECT COUNT(*) as count FROM cases WHERE priority = "High" AND status = "Open"').get();
    const casesByType = db.prepare('SELECT case_type, COUNT(*) as count FROM cases GROUP BY case_type').all();
    const casesByStatus = db.prepare('SELECT status, COUNT(*) as count FROM cases GROUP BY status').all();

    res.json({
      totalCases,
      openCases,
      highPriority,
      casesByType,
      casesByStatus
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update customer metrics (for testing)
app.post('/api/customers/:id/metrics', (req, res) => {
  const customerId = req.params.id;
  const { tpv, chargeback_rate, refund_rate, risk_score } = req.body;

  const stmt = db.prepare(`
    INSERT OR REPLACE INTO customer_metrics (customer_id, tpv, chargeback_rate, refund_rate, risk_score, last_updated)
    VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
  `);

  try {
    stmt.run(customerId, tpv, chargeback_rate, refund_rate, risk_score);
    res.json({ message: 'Customer metrics updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Case Management Server running on port ${PORT}`);
});

module.exports = app;
