// backend/case-server.js
const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

// Initialize SQLite database
const dbPath = path.join(__dirname, 'cases.db');
const db = new sqlite3.Database(dbPath);

// Create tables if they don't exist
db.serialize(() => {
  db.run(`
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
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS case_actions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      case_id INTEGER,
      action_type TEXT NOT NULL,
      action_details TEXT,
      performed_by TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (case_id) REFERENCES cases (id)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS customer_metrics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id TEXT NOT NULL,
      tpv REAL,
      chargeback_rate REAL,
      refund_rate REAL,
      risk_score INTEGER,
      last_updated DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
});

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

  db.all(query, params, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

// Get specific case with actions
app.get('/api/cases/:id', (req, res) => {
  const caseId = req.params.id;
  
  db.get(`
    SELECT c.*, cm.tpv, cm.chargeback_rate, cm.refund_rate, cm.risk_score
    FROM cases c
    LEFT JOIN customer_metrics cm ON c.customer_id = cm.customer_id
    WHERE c.id = ?
  `, [caseId], (err, caseRow) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    if (!caseRow) {
      res.status(404).json({ error: 'Case not found' });
      return;
    }

    // Get case actions
    db.all('SELECT * FROM case_actions WHERE case_id = ? ORDER BY created_at DESC', [caseId], (err, actions) => {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      
      res.json({
        ...caseRow,
        actions: actions
      });
    });
  });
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

  const query = `
    INSERT INTO cases (customer_id, customer_name, case_type, priority, threshold_breached, current_value, threshold_value, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `;

  db.run(query, [customer_id, customer_name, case_type, priority, threshold_breached, current_value, threshold_value, notes], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ id: this.lastID, message: 'Case created successfully' });
  });
});

// Update case
app.put('/api/cases/:id', (req, res) => {
  const caseId = req.params.id;
  const { status, priority, assigned_to, notes } = req.body;

  const query = `
    UPDATE cases 
    SET status = ?, priority = ?, assigned_to = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `;

  db.run(query, [status, priority, assigned_to, notes, caseId], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ message: 'Case updated successfully' });
  });
});

// Add case action
app.post('/api/cases/:id/actions', (req, res) => {
  const caseId = req.params.id;
  const { action_type, action_details, performed_by } = req.body;

  const query = `
    INSERT INTO case_actions (case_id, action_type, action_details, performed_by)
    VALUES (?, ?, ?, ?)
  `;

  db.run(query, [caseId, action_type, action_details, performed_by], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ id: this.lastID, message: 'Action added successfully' });
  });
});

// Dashboard summary
app.get('/api/dashboard/summary', (req, res) => {
  const queries = {
    totalCases: 'SELECT COUNT(*) as count FROM cases',
    openCases: 'SELECT COUNT(*) as count FROM cases WHERE status = "Open"',
    highPriority: 'SELECT COUNT(*) as count FROM cases WHERE priority = "High" AND status = "Open"',
    casesByType: 'SELECT case_type, COUNT(*) as count FROM cases GROUP BY case_type',
    casesByStatus: 'SELECT status, COUNT(*) as count FROM cases GROUP BY status'
  };

  const results = {};
  let completed = 0;
  const total = Object.keys(queries).length;

  Object.entries(queries).forEach(([key, query]) => {
    db.all(query, (err, rows) => {
      if (err) {
        console.error(`Error in ${key}:`, err);
        results[key] = key.includes('By') ? [] : { count: 0 };
      } else {
        results[key] = key.includes('By') ? rows : rows[0];
      }
      
      completed++;
      if (completed === total) {
        res.json(results);
      }
    });
  });
});

// Update customer metrics (for testing)
app.post('/api/customers/:id/metrics', (req, res) => {
  const customerId = req.params.id;
  const { tpv, chargeback_rate, refund_rate, risk_score } = req.body;

  const query = `
    INSERT OR REPLACE INTO customer_metrics (customer_id, tpv, chargeback_rate, refund_rate, risk_score, last_updated)
    VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
  `;

  db.run(query, [customerId, tpv, chargeback_rate, refund_rate, risk_score], function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ message: 'Customer metrics updated successfully' });
  });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Case Management Server running on port ${PORT}`);
});

module.exports = app;
