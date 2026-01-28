import React from 'react';

function MerchantActionsPage() {
  return (
    <div style={{ padding: '25px' }}>
      <div style={{ marginBottom: '25px' }}>
        <h2>Merchant Actions</h2>
        <p><em>(Sales side, customer not transacting, etc.)</em></p>
      </div>
      <div style={{ 
        padding: '20px', 
        backgroundColor: '#fff', 
        borderRadius: '8px', 
        boxShadow: '0 2px 8px rgba(0,0,0,0.07)' 
      }}>
        <p>This module is under construction.</p>
        <p>Future functionalities could include:</p>
        <ul>
          <li>Identifying merchants with declining TPV.</li>
          <li>Tracking last transaction dates.</li>
          <li>Automated outreach triggers or task creation for sales/account management.</li>
          <li>Reporting on merchant activity levels.</li>
        </ul>
      </div>
    </div>
  );
}

export default MerchantActionsPage;