// quick-test-integration.js - Test full integration
const API_BASE = 'http://localhost:3001/api';

async function testIntegration() {
  console.log('🧪 Testing Full Case Management Integration...\n');

  try {
    // 1. Test API is running
    console.log('1. Testing API connection...');
    const summaryResponse = await fetch(`${API_BASE}/dashboard/summary`);
    const summary = await summaryResponse.json();
    console.log('✅ API connected - Summary:', summary);

    // 2. Add sample customer data if not exists
    console.log('\n2. Adding sample customer data...');
    const customers = [
      { id: 'CUST001', tpv: 45000, chargeback_rate: 1.5, refund_rate: 3.2, risk_score: 65 },
      { id: 'CUST002', tpv: 320000, chargeback_rate: 0.8, refund_rate: 2.1, risk_score: 45 },
      { id: 'CUST003', tpv: 85000, chargeback_rate: 2.8, refund_rate: 12.5, risk_score: 85 }
    ];

    for (const customer of customers) {
      await fetch(`${API_BASE}/customers/${customer.id}/metrics`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tpv: customer.tpv,
          chargeback_rate: customer.chargeback_rate,
          refund_rate: customer.refund_rate,
          risk_score: customer.risk_score
        })
      });
    }
    console.log('✅ Sample data added');

    // 3. Test case creation
    console.log('\n3. Creating a test case...');
    const newCase = {
      customer_id: 'CUST888',
      customer_name: 'Integration Test Co',
      case_type: 'integration_test',
      priority: 'High',
      threshold_breached: 'Integration test case',
      current_value: 100,
      threshold_value: 50,
      notes: 'This is a test case created during integration testing'
    };

    const createResponse = await fetch(`${API_BASE}/cases`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newCase)
    });
    const caseResult = await createResponse.json();
    console.log('✅ Test case created:', caseResult);

    // 4. Get final case count
    console.log('\n4. Final case count check...');
    const casesResponse = await fetch(`${API_BASE}/cases`);
    const cases = await casesResponse.json();
    console.log(`✅ Total cases in system: ${cases.length}`);

    console.log('\n🎉 Integration test complete!');
    console.log('\n📋 Next steps:');
    console.log('1. Start React app: npm start');
    console.log('2. Login to your app');
    console.log('3. Navigate to "Case Management" in sidebar');
    console.log('4. You should see your cases!');
    console.log('\n🔗 Direct URL: http://localhost:3000/case-management');

  } catch (error) {
    console.error('❌ Integration test failed:', error.message);
    console.log('\nTroubleshooting:');
    console.log('- Is the case server running? (npm run case-server)');
    console.log('- Check the server logs for errors');
  }
}

testIntegration();
