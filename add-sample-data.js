// add-sample-data.js - Add sample customers via API
const API_BASE = 'http://localhost:3001/api';

const sampleCustomers = [
  { customer_id: 'CUST001', tpv: 45000, chargeback_rate: 1.5, refund_rate: 3.2, risk_score: 65 },    // Medium chargeback
  { customer_id: 'CUST002', tpv: 320000, chargeback_rate: 0.8, refund_rate: 2.1, risk_score: 45 },   // High TPV
  { customer_id: 'CUST003', tpv: 85000, chargeback_rate: 2.8, refund_rate: 12.5, risk_score: 85 },   // Multiple breaches
  { customer_id: 'CUST004', tpv: 125000, chargeback_rate: 0.3, refund_rate: 1.8, risk_score: 25 },   // All good
  { customer_id: 'CUST005', tpv: 280000, chargeback_rate: 0.9, refund_rate: 8.7, risk_score: 72 },   // TPV + refunds
];

async function addSampleData() {
  console.log('📊 Adding sample customer data via API...');
  
  for (const customer of sampleCustomers) {
    try {
      const response = await fetch(`${API_BASE}/customers/${customer.customer_id}/metrics`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tpv: customer.tpv,
          chargeback_rate: customer.chargeback_rate,
          refund_rate: customer.refund_rate,
          risk_score: customer.risk_score
        })
      });

      if (response.ok) {
        console.log(`✅ Added metrics for ${customer.customer_id}`);
      } else {
        console.log(`❌ Failed to add ${customer.customer_id}:`, await response.text());
      }
    } catch (error) {
      console.error(`❌ Error adding ${customer.customer_id}:`, error.message);
    }
  }

  console.log('\n🎉 Sample data added!');
  console.log('\nNow run: npm run simulate && npm run monitor');
  console.log('Then check: http://localhost:3000/case-management');
}

// Check if API is running
fetch(`${API_BASE}/dashboard/summary`)
  .then(() => {
    console.log('✅ API server is running, adding sample data...\n');
    addSampleData();
  })
  .catch(() => {
    console.error('❌ API server is not running!');
    console.log('Please start the backend server first:');
    console.log('npm run case-server');
  });
