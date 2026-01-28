// setup-case-management-better-sqlite.js - Database initialization script
const Database = require('better-sqlite3');
const path = require('path');

// Ensure backend directory exists
const fs = require('fs');
if (!fs.existsSync('backend')) {
  fs.mkdirSync('backend');
}

const dbPath = path.join(__dirname, 'backend', 'cases.db');
const db = new Database(dbPath);

console.log('🗄️  Setting up Case Management Database with better-sqlite3...');

try {
  // Create tables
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
      customer_id TEXT NOT NULL UNIQUE,
      tpv REAL,
      chargeback_rate REAL,
      refund_rate REAL,
      risk_score INTEGER,
      last_updated DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  console.log('✅ Tables created successfully');

  // Insert sample data
  const sampleCustomers = [
    ['CUST001', 'TechStart Inc', 45000, 1.5, 3.2, 65],
    ['CUST002', 'BigCorp Ltd', 320000, 0.8, 2.1, 45],
    ['CUST003', 'RiskyBiz Co', 85000, 2.8, 12.5, 85],
    ['CUST004', 'GoodClient', 125000, 0.3, 1.8, 25],
    ['CUST005', 'SpikyCo', 280000, 0.9, 8.7, 72]
  ];

  console.log('📊 Inserting sample customer data...');
  
  const stmt = db.prepare(`
    INSERT OR REPLACE INTO customer_metrics 
    (customer_id, tpv, chargeback_rate, refund_rate, risk_score, last_updated)
    VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
  `);

  sampleCustomers.forEach(customer => {
    try {
      stmt.run(...customer);
      console.log(`✅ Added customer ${customer[0]} - ${customer[1]}`);
    } catch (err) {
      console.error(`❌ Error inserting ${customer[0]}:`, err.message);
    }
  });

  // Create a sample case for demonstration
  const caseStmt = db.prepare(`
    INSERT INTO cases (customer_id, customer_name, case_type, priority, threshold_breached, current_value, threshold_value, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  try {
    caseStmt.run('CUST003', 'RiskyBiz Co', 'chargeback_rate', 'High', 'Chargeback rate 2.8% exceeds 2.0%', 2.8, 2.0, 'Auto-created case: Customer exceeded chargeback threshold');
    console.log('✅ Sample case created');
  } catch (err) {
    console.error('❌ Error creating sample case:', err.message);
  }

  console.log('\n🎉 Database setup complete!');
  console.log('\nNext steps:');
  console.log('1. Install better-sqlite3: npm install better-sqlite3');
  console.log('2. Start the backend: npm run case-server-alt');
  console.log('3. Run threshold monitor: python3 threshold_monitor.py --simulate && python3 threshold_monitor.py');
  console.log('4. Add route to your React app for /case-management');

} catch (err) {
  console.error('❌ Error setting up database:', err.message);
} finally {
  db.close();
  console.log('🔒 Database connection closed');
}
