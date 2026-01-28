import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import './MerchantDetailPage.css';
import LineChart from '../components/Charts/LineChart';
import BarChart from '../components/Charts/BarChart';

// --- Dummy Data ---
const initialDummyMerchants = {
  'MERCH001': { id: 'MERCH001', name: 'Biz One Inc.', riskTag: 'High', tpv: 150000, currentReservePercent: 20, recommendedReservePercent: 22, overrideActive: false, lastCalculated: '2025-06-04', currency: 'USD', email: 'contact@bizone.com', joinedDate: '2023-01-15', industry: 'E-commerce' },
  'MERCH002': { id: 'MERCH002', name: 'Innovate Solutions', riskTag: 'Medium', tpv: 75000, currentReservePercent: 10, recommendedReservePercent: 10, overrideActive: true, lastCalculated: '2025-06-04', currency: 'USD', email: 'info@innovate.io', joinedDate: '2022-07-20', industry: 'SaaS' },
  'MERCH003': { id: 'MERCH003', name: 'Alpha Goods', riskTag: 'Low', tpv: 250000, currentReservePercent: 5, recommendedReservePercent: 5, overrideActive: false, lastCalculated: '2025-06-04', currency: 'USD', email: 'support@alphagoods.com', joinedDate: '2021-03-10', industry: 'Retail' },
  'MERCH004': { id: 'MERCH004', name: 'Beta Retail', riskTag: 'Medium', tpv: 90000, currentReservePercent: 12, recommendedReservePercent: 15, overrideActive: false, lastCalculated: '2025-06-04', currency: 'USD', email: 'sales@betaretail.co', joinedDate: '2023-11-01', industry: 'Retail' },
  'MERCH005': { id: 'MERCH005', name: 'Gamma Services', riskTag: 'High', tpv: 12000, currentReservePercent: 25, recommendedReservePercent: 25, overrideActive: false, lastCalculated: '2025-06-04', currency: 'USD', email: 'help@gammaserv.net', joinedDate: '2024-02-28', industry: 'Services' },
};
const dummyHistoricalData = {
  'MERCH001': { labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], tpv: [120000, 125000, 135000, 130000, 145000, 150000], reservePercent: [20, 20, 20, 22, 22, 22], transactionCount: [1100, 1150, 1280, 1220, 1350, 1400] },
  'MERCH002': { labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], tpv: [70000, 72000, 68000, 71000, 74000, 75000], reservePercent: [10, 10, 10, 10, 10, 10], transactionCount: [800, 820, 790, 810, 850, 860] },
  'MERCH003': { labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], tpv: [220000, 230000, 235000, 241000, 248000, 250000], reservePercent: [5, 5, 5, 5, 5, 5], transactionCount: [2100, 2150, 2200, 2250, 2300, 2400] },
  'MERCH004': { labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], tpv: [85000, 88000, 92000, 89000, 91000, 90000], reservePercent: [12, 12, 12, 15, 15, 15], transactionCount: [950, 980, 1010, 990, 1000, 995] },
  'MERCH005': { labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], tpv: [10000, 11000, 12500, 11500, 11800, 12000], reservePercent: [25, 25, 25, 25, 25, 25], transactionCount: [150, 160, 175, 165, 168, 170] }
};
const initialDummyAuditLog = [
    { timestamp: '2025-06-03 10:30 AM', action: 'Override Applied', user: 'Admin', oldValue: '20%', newValue: '22%', justification: 'Matched new recommendation based on TPV spike.' },
    { timestamp: '2025-06-01 09:00 AM', action: 'Risk Tag Changed', user: 'Admin', oldValue: 'Medium', newValue: 'High', justification: 'Increased chargeback ratio observed.' },
];
// ---

function MerchantDetailPage() {
  const { merchantId } = useParams();
  const [merchant, setMerchant] = useState(null);
  const [historicalData, setHistoricalData] = useState({ labels: [], tpv: [], reservePercent: [], transactionCount: [] });
  const [isLoading, setIsLoading] = useState(true);
  
  const [showRiskModal, setShowRiskModal] = useState(false);
  const [newRiskTag, setNewRiskTag] = useState('');
  const [riskChangeJustification, setRiskChangeJustification] = useState('');

  const [overridePercent, setOverridePercent] = useState('');
  const [overrideJustification, setOverrideJustification] = useState('');

  // Move audit log to state so it can be updated
  const [auditLog, setAuditLog] = useState(initialDummyAuditLog);

  useEffect(() => {
    setIsLoading(true);
    setTimeout(() => {
      const foundMerchant = initialDummyMerchants[merchantId];
      const foundHistory = dummyHistoricalData[merchantId] || { labels: [], tpv: [], reservePercent: [], transactionCount: [] };
      setMerchant(foundMerchant);
      setHistoricalData(foundHistory);
      // Reset audit log for the specific merchant on load
      setAuditLog(initialDummyAuditLog); 
      if (foundMerchant) {
        setNewRiskTag(foundMerchant.riskTag);
      }
      setIsLoading(false);
    }, 500);
  }, [merchantId]);
  
  // Helper function to add a new entry to the audit log
  const addAuditLogEntry = (action, oldValue, newValue, justification) => {
    const newLog = {
      timestamp: new Date().toLocaleString(),
      action: action,
      user: 'Admin', // In a real app, this would be the logged-in user
      oldValue: oldValue,
      newValue: newValue,
      justification: justification
    };
    // Add the new log to the beginning of the array
    setAuditLog(prevLogs => [newLog, ...prevLogs]);
  };

  const handleApproveRecommendation = () => {
    const oldReserve = `${merchant.currentReservePercent}%`;
    const newReserve = `${merchant.recommendedReservePercent}%`;

    // Update state
    setMerchant(prev => ({...prev, currentReservePercent: prev.recommendedReservePercent, overrideActive: false}));
    
    // Log the action
    addAuditLogEntry('Recommendation Approved', oldReserve, newReserve, 'User approved system recommendation.');
    
    // Notify user
    alert(`Recommendation approved! Reserve updated to ${newReserve}.`);
  };

  const handleApplyOverride = (e) => {
    e.preventDefault();
    if (!overridePercent || !overrideJustification.trim()) {
        alert("Please enter both an override percentage and a justification.");
        return;
    }

    const oldReserve = `${merchant.currentReservePercent}%`;
    const newReserve = `${overridePercent}%`;
    
    // Update state
    setMerchant(prev => ({...prev, currentReservePercent: parseFloat(overridePercent), overrideActive: true}));
    
    // Log the action
    addAuditLogEntry('Reserve Override Applied', oldReserve, newReserve, overrideJustification);
    
    // Notify user and reset form
    alert(`Override of ${newReserve} applied successfully.`);
    setOverridePercent('');
    setOverrideJustification('');
  };

  const handleChangeRiskTag = (e) => {
    e.preventDefault();
    // **BUG FIX**: Justification is now mandatory.
    if (!riskChangeJustification.trim()) {
        alert("Justification is mandatory to change the risk tag.");
        return;
    }

    const oldTag = merchant.riskTag;
    
    // Log the action FIRST
    addAuditLogEntry('Risk Tag Changed', oldTag, newRiskTag, riskChangeJustification);
    
    // Update state
    setMerchant(prev => ({...prev, riskTag: newRiskTag}));
    
    // **BUG FIX**: Notify user and close modal
    alert(`Risk tag for ${merchant.name} successfully changed to ${newRiskTag}.`);
    setShowRiskModal(false);
    setRiskChangeJustification('');
  };

  const getRiskTagClass = (riskTag) => {
    if (!riskTag) return '';
    switch (riskTag.toLowerCase()) {
      case 'high': return 'risk-tag-high';
      case 'medium': return 'risk-tag-medium';
      case 'low': return 'risk-tag-low';
      default: return '';
    }
  };

  // --- Chart data preparation (remains the same) ---
  const tpvTrendData = useMemo(() => ({ labels: historicalData.labels, datasets: [{ label: `TPV (${merchant?.currency || 'USD'})`, data: historicalData.tpv, borderColor: '#3498db', backgroundColor: 'rgba(52, 152, 219, 0.2)', fill: true, tension: 0.4 }] }), [historicalData, merchant]);
  const reserveAmountVsPercentData = useMemo(() => {
    const reserveAmounts = historicalData.tpv.map((tpvValue, index) => (tpvValue * (historicalData.reservePercent[index] || 0)) / 100);
    return {
      labels: historicalData.labels,
      datasets: [
        { type: 'bar', label: 'Reserve Amount ($)', data: reserveAmounts, backgroundColor: 'rgba(149, 165, 166, 0.6)', yAxisID: 'y_amount' },
        { type: 'line', label: 'Reserve %', data: historicalData.reservePercent, borderColor: '#e74c3c', backgroundColor: 'rgba(231, 76, 60, 0.5)', yAxisID: 'y_percent', tension: 0.4, borderWidth: 2, pointRadius: 4 },
      ],
    };
  }, [historicalData]);
  const transactionVolumeData = useMemo(() => ({ labels: historicalData.labels, datasets: [{ label: 'Number of Transactions', data: historicalData.transactionCount, backgroundColor: '#2ecc71', borderColor: '#27ae60', borderWidth: 1 }] }), [historicalData]);
  const genericChartOptions = (title) => ({ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, title: { display: true, text: title, font: {size: 14, weight: '500'}, color: '#34495e', padding: {bottom: 15} }, tooltip: { enabled: true, backgroundColor: '#2c3e50' } }, scales: { x: { grid: { display: false } }, y: { grid: { color: '#ecf0f1' } } } });
  const reserveAmountVsPercentOptions = { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'top', labels: {font: {size: 12}} }, title: { display: true, text: 'Reserve Amount ($) vs. Reserve %', font: {size: 14, weight: '500'}, color: '#34495e', padding: {bottom: 15} }, tooltip: { mode: 'index', intersect: false } }, scales: { x: { grid: { display: false } }, y_amount: { type: 'linear', display: true, position: 'left', title: {display: true, text: 'Reserve Amount ($)'}, grid: { drawOnChartArea: false }, ticks: { callback: (value) => '$' + (value/1000) + 'k' } }, y_percent: { type: 'linear', display: true, position: 'right', title: {display: true, text: 'Reserve (%)'}, grid: { drawOnChartArea: false }, ticks: { callback: (value) => value + '%' } } } };
  // ---

  if (isLoading) { return <div className="loading-message">Loading merchant details...</div>; }
  if (!merchant) { return <div className="error-message-container"><h2>Merchant Not Found</h2><p>Could not find details for merchant ID: {merchantId}</p><Link to="/dashboard" className="button-link">Back to Dashboard</Link></div>; }
  
  const calculatedAppliedReserveAmount = (merchant.tpv * (merchant.currentReservePercent / 100));
  const calculatedRecommendedReserveAmount = (merchant.tpv * (merchant.recommendedReservePercent / 100));

  return (
    <div className="merchant-detail-page">
      <div className="page-header"><Link to="/dashboard" className="back-link">&larr; Back to Dashboard</Link><h2>Merchant Details: {merchant.name} ({merchant.id})</h2></div>
      <div className="details-grid">
        <section className="detail-card info-card">
          <h3>Current Status & Information</h3>
          <div className="info-grid">
            <p><strong>Merchant ID:</strong> {merchant.id}</p>
            <p><strong>Name:</strong> {merchant.name}</p>
            <p><strong>Industry:</strong> {merchant.industry}</p>
            <p><strong>Joined Date:</strong> {merchant.joinedDate}</p>
            <p><strong>Email:</strong> {merchant.email}</p>
            <p><strong>Monthly TPV ({merchant.currency}):</strong> {merchant.tpv.toLocaleString()}</p>
            <p>
              <strong>Risk Tag:</strong> 
              <span className={`risk-tag ${getRiskTagClass(merchant.riskTag)}`}>{merchant.riskTag}</span>
              <button onClick={() => setShowRiskModal(true)} className="inline-action-button">Change</button>
            </p>
            <p><strong>Current Applied Reserve:</strong> {merchant.currentReservePercent}% (${calculatedAppliedReserveAmount.toLocaleString(undefined, {minimumFractionDigits:2, maximumFractionDigits:2})})</p>
            <p><strong>Override Active:</strong> <span className={merchant.overrideActive ? 'status-yes' : 'status-no'}>{merchant.overrideActive ? 'Yes' : 'No'}</span></p>
            <p><strong>Last Calculated:</strong> {merchant.lastCalculated}</p>
          </div>
        </section>
        
        <section className="detail-card actions-card">
          <h3>Recommendation & Actions</h3>
          <div className="recommendation-details">
            <p><strong>Latest Recommended Reserve:</strong> {merchant.recommendedReservePercent}% (${calculatedRecommendedReserveAmount.toLocaleString(undefined, {minimumFractionDigits:2, maximumFractionDigits:2})})</p>
            {merchant.currentReservePercent !== merchant.recommendedReservePercent && !merchant.overrideActive && (
              <button onClick={handleApproveRecommendation} className="action-button approve-button">
                Approve Recommendation
              </button>
            )}
             {(merchant.currentReservePercent === merchant.recommendedReservePercent && !merchant.overrideActive) && (
                <p className="status-ok">Current reserve matches recommendation.</p>
            )}
          </div>
          <form onSubmit={handleApplyOverride} className="override-form">
            <h4>Set Manual Override</h4>
            <div className="form-group">
              <label htmlFor="overridePercent">Override Reserve %:</label>
              <input type="number" id="overridePercent" value={overridePercent} onChange={(e) => setOverridePercent(e.target.value)} placeholder="e.g., 18" step="0.1" min="0" max="100" />
            </div>
            <div className="form-group">
              <label htmlFor="overrideJustification">Justification:</label>
              <textarea id="overrideJustification" value={overrideJustification} onChange={(e) => setOverrideJustification(e.target.value)} placeholder="Reason for overriding..." rows="3" />
            </div>
            <button type="submit" className="action-button override-button">Apply Override</button>
          </form>
        </section>

        <section className="detail-card history-card full-width-card">
          <h3>Historical Data (Last 6 Months)</h3>
          <div className="three-charts-container">
            <div className="chart-item">
              <LineChart chartData={tpvTrendData} chartOptions={genericChartOptions('TPV Trend ($)')} />
            </div>
            <div className="chart-item">
              <BarChart chartData={reserveAmountVsPercentData} chartOptions={reserveAmountVsPercentOptions} />
            </div>
            <div className="chart-item">
              <BarChart chartData={transactionVolumeData} chartOptions={genericChartOptions('Transaction Volume')} />
            </div>
          </div>
        </section>

        <section className="detail-card audit-log-card full-width-card">
            <h3>Activity Log</h3>
            <div className="table-responsive">
                <table className="audit-table">
                    <thead><tr><th>Timestamp</th><th>Action</th><th>User</th><th>Old Value</th><th>New Value</th><th>Justification</th></tr></thead>
                    <tbody>
                        {auditLog.map((log, index) => (
                            <tr key={index}><td>{log.timestamp}</td><td>{log.action}</td><td>{log.user}</td><td>{log.oldValue}</td><td>{log.newValue}</td><td>{log.justification}</td></tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </section>
      </div>

      {showRiskModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Change Risk Tag for {merchant.name}</h3>
            <form onSubmit={handleChangeRiskTag}>
              <div className="form-group">
                <label htmlFor="currentRiskTag">Current Tag:</label>
                <input type="text" id="currentRiskTag" value={merchant.riskTag} disabled />
              </div>
              <div className="form-group">
                <label htmlFor="newRiskTag">New Tag:</label>
                <select id="newRiskTag" value={newRiskTag} onChange={(e) => setNewRiskTag(e.target.value)}>
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="riskChangeJustification">Justification*:</label>
                <textarea 
                    id="riskChangeJustification" 
                    value={riskChangeJustification}
                    onChange={(e) => setRiskChangeJustification(e.target.value)}
                    placeholder="Reason for changing risk tag..."
                    rows="3"
                    required
                />
              </div>
              <div className="modal-actions">
                <button type="submit" className="action-button approve-button">Save Change</button>
                <button type="button" onClick={() => setShowRiskModal(false)} className="action-button cancel-button">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default MerchantDetailPage;