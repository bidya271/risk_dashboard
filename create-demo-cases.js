// create-demo-cases.js - Create realistic demo cases for the modern UI
const API_BASE = 'http://localhost:3001/api';

const demoCustomers = [
  {
    customer_id: 'MERCH001',
    customer_name: 'TechFlow Solutions',
    tpv: 450000,
    chargeback_rate: 3.2,
    refund_rate: 15.8,
    risk_score: 92,
    case_type: 'chargeback_rate',
    priority: 'High',
    threshold_breached: 'Critical chargeback spike: 3.2% exceeds 2.0% threshold',
    current_value: 3.2,
    threshold_value: 2.0
  },
  {
    customer_id: 'MERCH002', 
    customer_name: 'Digital Commerce Inc',
    tpv: 850000,
    chargeback_rate: 1.8,
    refund_rate: 12.4,
    risk_score: 78,
    case_type: 'refund_rate',
    priority: 'High',
    threshold_breached: 'High refund activity: 12.4% exceeds 10.0% threshold',
    current_value: 12.4,
    threshold_value: 10.0
  },
  {
    customer_id: 'MERCH003',
    customer_name: 'QuickPay Services',
    tpv: 1250000,
    chargeback_rate: 0.9,
    refund_rate: 4.2,
    risk_score: 85,
    case_type: 'tpv_spike',
    priority: 'Medium',
    threshold_breached: 'Unusual processing volume: $1.25M exceeds $300K threshold',
    current_value: 1250000,
    threshold_value: 300000
  },
  {
    customer_id: 'MERCH004',
    customer_name: 'RetailMax Corporation',
    tpv: 320000,
    chargeback_rate: 2.5,
    refund_rate: 8.9,
    risk_score: 88,
    case_type: 'chargeback_rate',
    priority: 'High',
    threshold_breached: 'Chargeback rate violation: 2.5% exceeds 2.0% threshold',
    current_value: 2.5,
    threshold_value: 2.0
  },
  {
    customer_id: 'MERCH005',
    customer_name: 'CloudTech Ventures',
    tpv: 180000,
    chargeback_rate: 1.1,
    refund_rate: 6.8,
    risk_score: 72,
    case_type: 'risk_score',
    priority: 'Medium',
    threshold_breached: 'Risk score elevated: 72 exceeds 60 threshold',
    current_value: 72,
    threshold_value: 60
  },
  {
    customer_id: 'MERCH006',
    customer_name: 'FastFood Franchises',
    tpv: 95000,
    chargeback_rate: 4.1,
    refund_rate: 18.3,
    risk_score: 95,
    case_type: 'chargeback_rate',
    priority: 'High',
    threshold_breached: 'CRITICAL: Multiple violations - CB: 4.1%, Refunds: 18.3%',
    current_value: 4.1,
    threshold_value: 2.0
  }
];

async function createDemoCases() {
  console.log('🎬 Creating realistic demo cases for the modern case management system...\n');

  try {
    // First, add customer metrics
    console.log('📊 Adding customer metrics...');
    for (const customer of demoCustomers) {
      const metricsResponse = await fetch(`${API_BASE}/customers/${customer.customer_id}/metrics`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tpv: customer.tpv,
          chargeback_rate: customer.chargeback_rate,
          refund_rate: customer.refund_rate,
          risk_score: customer.risk_score
        })
      });

      if (metricsResponse.ok) {
        console.log(`✅ Added metrics for ${customer.customer_name}`);
      }
    }

    console.log('\n💼 Creating cases...');
    // Then create cases
    for (const customer of demoCustomers) {
      const caseResponse = await fetch(`${API_BASE}/cases`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_id: customer.customer_id,
          customer_name: customer.customer_name,
          case_type: customer.case_type,
          priority: customer.priority,
          threshold_breached: customer.threshold_breached,
          current_value: customer.current_value,
          threshold_value: customer.threshold_value,
          notes: `Auto-generated case for ${customer.customer_name} - requires immediate attention`
        })
      });

      if (caseResponse.ok) {
        const result = await caseResponse.json();
        console.log(`✅ Created case #${result.id} for ${customer.customer_name}`);

        // Add some sample actions for variety
        const sampleActions = [
          {
            action_type: 'email_sent',
            action_details: 'Initial risk notification sent to merchant',
            performed_by: 'Risk Team'
          },
          {
            action_type: 'account_review',
            action_details: 'Preliminary account review completed - flagged for enhanced monitoring',
            performed_by: 'Operations Team'
          }
        ];

        // Add actions to some cases
        if (Math.random() > 0.5) {
          for (const action of sampleActions) {
            await fetch(`${API_BASE}/cases/${result.id}/actions`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(action)
            });
          }
          console.log(`  ➤ Added sample actions to case #${result.id}`);
        }
      }
    }

    console.log('\n🎉 Demo cases created successfully!');
    console.log('\n📋 What you now have:');
    console.log('• 6 realistic merchant cases with varying risk levels');
    console.log('• High-risk cases with critical chargeback/refund issues'); 
    console.log('• Medium-risk cases with TPV spikes and elevated scores');
    console.log('• Rich customer metrics for informed decision making');
    console.log('• Sample action history on some cases');
    
    console.log('\n🔄 New UI Features:');
    console.log('• Toggle between Tile View and List View');
    console.log('• Professional design without emoji icons');
    console.log('• Compact table view for power users');
    console.log('• Visual risk indicators and quick actions');
    
    console.log('\n🚀 Try these operations workflows:');
  console.log('1. Switch between Tile and List views');
  console.log('2. Block payouts for high-risk merchants');
  console.log('3. View merchant dashboards for detailed analysis');
  console.log('4. Use filters to focus on specific case types');
  
  console.log('\n🔗 Navigate to: http://localhost:3000/case-management');

  } catch (error) {
    console.error('❌ Error creating demo cases:', error.message);
    console.log('\nMake sure the case server is running: npm run case-server');
  }
}

// Check if API is running
fetch(`${API_BASE}/dashboard/summary`)
  .then(() => {
    console.log('✅ API server detected, creating demo cases...\n');
    createDemoCases();
  })
  .catch(() => {
    console.error('❌ API server is not running!');
    console.log('\nPlease start the backend server first:');
    console.log('npm run case-server');
  });
