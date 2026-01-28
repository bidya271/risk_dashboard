// update-schema-financial.js - Add financial columns to support executive metrics
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'backend', 'cases.db');
const db = new sqlite3.Database(dbPath);

console.log('🏦 Adding financial risk metrics to database schema...\n');

db.serialize(() => {
  // Add new columns to customer_metrics table for financial data
  const alterQueries = [
    'ALTER TABLE customer_metrics ADD COLUMN avg_transaction REAL DEFAULT 0',
    'ALTER TABLE customer_metrics ADD COLUMN transaction_count INTEGER DEFAULT 0', 
    'ALTER TABLE customer_metrics ADD COLUMN reserve_balance REAL DEFAULT 0',
    'ALTER TABLE customer_metrics ADD COLUMN reserve_health REAL DEFAULT 0',
    'ALTER TABLE customer_metrics ADD COLUMN recommended_reserve REAL DEFAULT 0',
    'ALTER TABLE customer_metrics ADD COLUMN current_reserve REAL DEFAULT 0'
  ];

  let completed = 0;
  const total = alterQueries.length;

  alterQueries.forEach((query, index) => {
    db.run(query, (err) => {
      if (err && !err.message.includes('duplicate column name')) {
        console.error(`❌ Error adding column ${index + 1}:`, err.message);
      } else if (!err) {
        console.log(`✅ Added financial metric column ${index + 1}/${total}`);
      }
      
      completed++;
      if (completed === total) {
        console.log('\n🎉 Database schema updated with financial metrics!');
        console.log('\n📊 New metrics available:');
        console.log('• Average Transaction Value');
        console.log('• Transaction Count'); 
        console.log('• Reserve Balance (including negative reserves)');
        console.log('• Reserve Health Coverage Ratio');
        console.log('• Recommended Reserve Amount');
        console.log('• Current Reserve Amount');
        
        console.log('\n💡 These metrics align with your executive dashboard');
        console.log('Now operations can see the same financial risk data that leadership monitors');
        
        db.close();
      }
    });
  });
});
