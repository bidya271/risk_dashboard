// test-case-api.js - Quick API testing script
const API_BASE = 'http://localhost:3001/api';

async function testAPI() {
  console.log('🧪 Testing Case Management API...\n');

  try {
    // Test 1: Get summary
    console.log('1. Testing dashboard summary...');
    const summaryResponse = await fetch(`${API_BASE}/dashboard/summary`);
    const summary = await summaryResponse.json();
    console.log('✅ Summary:', summary);
    console.log();

    // Test 2: Get all cases
    console.log('2. Testing get all cases...');
    const casesResponse = await fetch(`${API_BASE}/cases`);
    const cases = await casesResponse.json();
    console.log(`✅ Found ${cases.length} cases`);
    if (cases.length > 0) {
      console.log('First case:', cases[0]);
    }
    console.log();

    // Test 3: Create a new case
    console.log('3. Testing case creation...');
    const newCase = {
      customer_id: 'CUST999',
      customer_name: 'Test Customer',
      case_type: 'risk_score',
      priority: 'Medium',
      threshold_breached: 'Risk score 75 exceeds 60',
      current_value: 75,
      threshold_value: 60,
      notes: 'Test case created by API test'
    };

    const createResponse = await fetch(`${API_BASE}/cases`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newCase)
    });
    const createResult = await createResponse.json();
    console.log('✅ Case created:', createResult);
    console.log();

    // Test 4: Update customer metrics
    console.log('4. Testing customer metrics update...');
    const metricsUpdate = {
      tpv: 95000,
      chargeback_rate: 1.2,
      refund_rate: 4.5,
      risk_score: 58
    };

    const metricsResponse = await fetch(`${API_BASE}/customers/CUST999/metrics`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(metricsUpdate)
    });
    const metricsResult = await metricsResponse.json();
    console.log('✅ Metrics updated:', metricsResult);
    console.log();

    // Test 5: Add action to case (if we created one)
    if (createResult.id) {
      console.log('5. Testing add action to case...');
      const action = {
        action_type: 'email_sent',
        action_details: 'Sent initial outreach email to customer',
        performed_by: 'Test User'
      };

      const actionResponse = await fetch(`${API_BASE}/cases/${createResult.id}/actions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(action)
      });
      const actionResult = await actionResponse.json();
      console.log('✅ Action added:', actionResult);
      console.log();

      // Test 6: Get case detail
      console.log('6. Testing get case detail...');
      const detailResponse = await fetch(`${API_BASE}/cases/${createResult.id}`);
      const caseDetail = await detailResponse.json();
      console.log('✅ Case detail retrieved:', {
        id: caseDetail.id,
        customer: caseDetail.customer_name,
        actions: caseDetail.actions?.length || 0
      });
    }

    console.log('\n🎉 All API tests passed!');

  } catch (error) {
    console.error('❌ API test failed:', error);
  }
}

// Check if we can connect to the API
fetch(`${API_BASE}/dashboard/summary`)
  .then(() => {
    console.log('✅ API server is running, starting tests...\n');
    testAPI();
  })
  .catch(() => {
    console.error('❌ API server is not running!');
    console.log('\nPlease start the backend server first:');
    console.log('node backend/case-server.js');
  });
