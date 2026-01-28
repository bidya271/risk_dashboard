// update-merchant-mapping.js - Fix merchant ID mapping and add financial metrics
const API_BASE = 'http://localhost:3001/api';

const financialRiskMerchants = [
  {
    customer_id: 'MERCH001',
    customer_name: 'TechFlow Solutions',
    tpv: 1610000,          // $1.61M from dashboard
    avg_transaction: 696,   // $696 from dashboard
    transaction_count: 5735,
    chargeback_rate: 3.2,
    refund_rate: 15.8,
    risk_score: 92,
    reserve_balance: -1210000,  // -$1.21M negative reserve (CRITICAL)
    reserve_health: 7.86,       // 7.86% coverage ratio (RED FLAG)
    recommended_reserve: 1320000, // $1.32M needed
    current_reserve: 104000,    // $104k current
    case_type: 'negative_reserve',
    priority: 'High',
    threshold_breached: 'CRITICAL: Negative reserve -$1.21M with only 7.86% coverage ratio',
    current_value: -1210000,
    threshold_value: 0
  },
  {
    customer_id: 'MERCH002',
    customer_name: 'QuickPay Services', 
    tpv: 850000,
    avg_transaction: 425,
    transaction_count: 2000,
    chargeback_rate: 1.8,
    refund_rate: 12.4,
    risk_score: 78,
    reserve_balance: 45000,
    reserve_health: 12.5,
    recommended_reserve: 125000,
    current_reserve: 45000,
    case_type: 'reserve_deficit',
    priority: 'High',
    threshold_breached: 'Reserve deficit: Need $80k more to meet recommended levels',
    current_value: 45000,
    threshold_value: 125000
  },
  {
    customer_id: 'MERCH003',
    customer_name: 'Digital Commerce Inc',
    tpv: 1250000,
    avg_transaction: 890,
    transaction_count: 1404,
    chargeback_rate: 0.9,
    refund_rate: 4.2,
    risk_score: 85,
    reserve_balance: 180000,
    reserve_health: 35.8,
    recommended_reserve: 200000,
    current_reserve: 180000,
    case_type: 'tpv_spike',
    priority: 'Medium',
    threshold_breached: 'TPV spike: $1.25M volume 400% above historical average',
    current_value: 1250000,
    threshold_value: 300000
  },
  {
    customer_id: 'MERCH004',
    customer_name: 'RetailMax Corporation',
    tpv: 320000,
    avg_transaction: 156,
    transaction_count: 2051,
    chargeback_rate: 2.5,
    refund_rate: 8.9,
    risk_score: 88,
    reserve_balance: -85000,    // Negative reserve
    reserve_health: 15.2,
    recommended_reserve: 95000,
    current_reserve: 10000,
    case_type: 'negative_reserve',
    priority: 'High', 
    threshold_breached: 'Negative reserve: -$85k with high chargeback rate 2.5%',
    current_value: -85000,
    threshold_value: 0
  },
  {
    customer_id: 'MERCH005',
    customer_name: 'FastFood Franchises',
    tpv: 95000,
    avg_transaction: 28,
    transaction_count: 3393,
    chargeback_rate: 4.1,
    refund_rate: 18.3,
    risk_score: 95,
    reserve_balance: -45000,    // Negative reserve
    reserve_health: 8.1,        // Very low coverage
    recommended_reserve: 185000,
    current_reserve: 15000,
    case_type: 'critical_risk',
    priority: 'High',
    threshold_breached: 'CRITICAL: Multiple violations - CB: 4.1%, Refunds: 18.3%, Negative reserve',
    current_value: 4.1,
    threshold_value: 2.0
  },
  {
    customer_id: 'MERCH006',
    customer_name: 'CloudTech Ventures',
    tpv: 180000,
    avg_transaction: 245,
    transaction_count: 735,
    chargeback_rate: 1.1,
    refund_rate: 6.8,
    risk_score: 72,
    reserve_balance: 85000,
    reserve_health: 45.2,       // Healthy reserve
    recommended_reserve: 90000,
    current_reserve: 85000,
    case_type: 'risk_score',
    priority: 'Medium',
    threshold_breached: 'Risk score elevated: 72 exceeds 60 threshold',
    current_value: 72,
    threshold_value: 60
  }
];

async function updateMerchantMapping() {
  console.log('🔄 Updating merchant mapping and adding financial risk metrics...\n');

  try {
    // First, add enhanced customer metrics with financial data
    console.log('💰 Adding enhanced financial metrics...');
    for (const merchant of financialRiskMerchants) {
      const metricsResponse = await fetch(`${API_BASE}/customers/${merchant.customer_id}/metrics`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tpv: merchant.tpv,
          avg_transaction: merchant.avg_transaction,
          transaction_count: merchant.transaction_count,
          chargeback_rate: merchant.chargeback_rate,
          refund_rate: merchant.refund_rate,
          risk_score: merchant.risk_score,
          reserve_balance: merchant.reserve_balance,
          reserve_health: merchant.reserve_health,
          recommended_reserve: merchant.recommended_reserve,
          current_reserve: merchant.current_reserve
        })
      });

      if (metricsResponse.ok) {
        console.log(`✅ Updated ${merchant.customer_name} - Reserve: ${merchant.reserve_balance >= 0 ? '$' + merchant.reserve_balance.toLocaleString() : '-$' + Math.abs(merchant.reserve_balance).toLocaleString()}`);
      }
    }

    console.log('\n💼 Creating financial risk cases...');
    // Create cases with proper merchant IDs and financial focus
    for (const merchant of financialRiskMerchants) {
      const caseResponse = await fetch(`${API_BASE}/cases`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_id: merchant.customer_id,
          customer_name: merchant.customer_name,
          case_type: merchant.case_type,
          priority: merchant.priority,
          threshold_breached: merchant.threshold_breached,
          current_value: merchant.current_value,
          threshold_value: merchant.threshold_value,
          notes: `Financial risk case - Reserve health: ${merchant.reserve_health}% | Current reserve: $${merchant.current_reserve?.toLocaleString()} | Recommended: $${merchant.recommended_reserve?.toLocaleString()}`
        })
      });

      if (caseResponse.ok) {
        const result = await caseResponse.json();
        console.log(`✅ Created case #${result.id} for ${merchant.customer_name}`);
        
        // Add financial context actions
        const financialActions = [
          {
            action_type: 'reserve_analysis',
            action_details: `Reserve analysis completed: Current $${merchant.current_reserve?.toLocaleString()}, Recommended $${merchant.recommended_reserve?.toLocaleString()}, Health ${merchant.reserve_health}%`,
            performed_by: 'Financial Risk Team'
          }
        ];

        if (merchant.reserve_balance < 0) {
          financialActions.push({
            action_type: 'negative_reserve_alert',
            action_details: `URGENT: Negative reserve balance of ${merchant.reserve_balance >= 0 ? '$' + merchant.reserve_balance.toLocaleString() : '-$' + Math.abs(merchant.reserve_balance).toLocaleString()} requires immediate attention`,
            performed_by: 'Risk Operations'
          });
        }

        // Add the actions to the case
        for (const action of financialActions) {
          await fetch(`${API_BASE}/cases/${result.id}/actions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(action)
          });
        }
        console.log(`  ➤ Added financial context actions to case #${result.id}`);
      }
    }

    console.log('\n🎉 Merchant mapping and financial metrics updated!');
    console.log('\n📊 Executive Summary Metrics Now Available:');
    console.log('• Negative Reserve Monitoring (Critical for leadership)');
    console.log('• Reserve Health Coverage Ratios'); 
    console.log('• TPV vs Transaction Count Analysis');
    console.log('• Financial Risk Exposure Assessment');
    console.log('• Recommended vs Current Reserve Gaps');
    
    console.log('\n🚨 Critical Cases Created:');
    console.log('• MERCH001: -$1.21M negative reserve (URGENT)');
    console.log('• MERCH004: -$85k negative reserve + high chargebacks');
    console.log('• MERCH005: -$45k negative reserve + 4.1% CB rate');
    
    console.log('\n🔗 Merchant Dashboard Links Now Work:');
    console.log('• Cases use MERCH001, MERCH002, etc. (matching your dashboard)');
    console.log('• Click "View Merchant" to see full financial dashboard');
    console.log('• Navigate to: http://localhost:3000/case-management');

  } catch (error) {
    console.error('❌ Error updating merchant mapping:', error.message);
    console.log('\nMake sure the case server is running: npm run case-server');
  }
}

// Check if API is running
fetch(`${API_BASE}/dashboard/summary`)
  .then(() => {
    console.log('✅ API server detected, updating merchant data...\n');
    updateMerchantMapping();
  })
  .catch(() => {
    console.error('❌ API server is not running!');
    console.log('\nPlease start the backend server first:');
    console.log('npm run case-server');
  });
