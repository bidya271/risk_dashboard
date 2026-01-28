// setup-case-management.js - Database initialization script
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Ensure backend directory exists
const fs = require('fs');
if (!fs.existsSync('backend')) {
  fs.mkdirSync('backend');
}

const dbPath = path.join(__dirname, 'backend', 'cases.db');
const db = new sqlite3.Database(dbPath);

console.log('🗄️  Setting up Case Management Database...');

db.serialize(() => {
  // Create cases table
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
  `, (err) => {
    if (err) {
      console.error('❌ Error creating cases table:', err);
    } else {
      console.log('✅ Cases table created');
    }
  });

  // Create case_actions table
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
  `, (err) => {
    if (err) {
      console.error('❌ Error creating case_actions table:', err);
    } else {
      console.log('✅ Case actions table created');
    }
  });

  // Create customer_metrics table
  db.run(`
    CREATE TABLE IF NOT EXISTS customer_metrics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id TEXT NOT NULL UNIQUE,
      tpv REAL,
      chargeback_rate REAL,
      refund_rate REAL,
      risk_score INTEGER,
      last_updated DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) {
      console.error('❌ Error creating customer_metrics table:', err);
    } else {
      console.log('✅ Customer metrics table created');
    }
  });

  // Insert sample data
  const sampleCustomers = [
    ['CUST001', 45000, 1.5, 3.2, 65],    // TechStart Inc: Medium chargeback
    ['CUST002', 320000, 0.8, 2.1, 45],   // BigCorp Ltd: High TPV
    ['CUST003', 85000, 2.8, 12.5, 85],   // RiskyBiz Co: Multiple breaches
    ['CUST004', 125000, 0.3, 1.8, 25],   // GoodClient: All good
    ['CUST005', 280000, 0.9, 8.7, 72],   // SpikyCo: TPV + refunds
  ];

  console.log('📊 Inserting sample customer data...');
  
  const stmt = db.prepare(`
    INSERT OR REPLACE INTO customer_metrics 
    (customer_id, tpv, chargeback_rate, refund_rate, risk_score, last_updated)
    VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
  `);

  sampleCustomers.forEach(customer => {
    stmt.run(customer[0], customer[1], customer[2], customer[3], customer[4], (err) => {
      if (err) {
        console.error(`❌ Error inserting ${customer[0]}:`, err);
      } else {
        console.log(`✅ Added customer ${customer[0]} - ${customer[1]}`);
      }
    });
  });

  stmt.finalize();

  // Create a sample case for demonstration
  db.run(`
    INSERT INTO cases (customer_id, customer_name, case_type, priority, threshold_breached, current_value, threshold_value, notes)
    VALUES ('CUST003', 'RiskyBiz Co', 'chargeback_rate', 'High', 'Chargeback rate 2.8% exceeds 2.0%', 2.8, 2.0, 'Auto-created case: Customer exceeded chargeback threshold')
  `, (err) => {
    if (err) {
      console.error('❌ Error creating sample case:', err);
    } else {
      console.log('✅ Sample case created');
    }
  });

  console.log('\n🎉 Database setup complete!');
  console.log('\nNext steps:');
  console.log('1. Install dependencies: npm install express cors sqlite3');
  console.log('2. Start the backend: node backend/case-server.js');
  console.log('3. Run threshold monitor: python3 threshold_monitor.py --simulate && python3 threshold_monitor.py');
  console.log('4. Add route to your React app for /case-management');
});

db.close((err) => {
  if (err) {
    console.error('❌ Error closing database:', err);
  } else {
    console.log('🔒 Database connection closed');
  }
});
