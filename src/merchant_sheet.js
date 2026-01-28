
import React, { useState, useEffect, useMemo } from 'react'; // Added useMemo
import { useParams, Link } from 'react-router-dom';
import './MerchantDetailPage.css';

// YOUR DEPLOYED APPS SCRIPT URL
const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyk4N-WD5evF1WGs_do9l7ZvKJDv5jkbTuV9sJWGCtvNBc2a8bCDxY5G7LDctJWNbWI/exec';
const MERCHANT_ID_FIELD_IN_GSHEET = 'adyen_merchant_id';

const riskCategories = ['Financial', 'Operational', 'Security', 'Compliance', 'Strategic', 'Reputational', 'Other'];

// Helper to parse dates consistently
const parseDate = (dateString) => {
    if (!dateString) return null;
    const date = new Date(dateString);
    return isNaN(date.getTime()) ? null : date;
};

function MerchantDetailPage() {
  const { merchantId: routeMerchantId } = useParams();
  const [merchantDetails, setMerchantDetails] = useState(null);
  const [historicalTPV, setHistoricalTPV] = useState([]);
  const [additionalInfoParsed, setAdditionalInfoParsed] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [showRiskModal, setShowRiskModal] = useState(false);
  const [newRiskTag, setNewRiskTag] = useState('Low');
  const [riskChangeJustification, setRiskChangeJustification] = useState('');
  const [overridePercent, setOverridePercent] = useState(''); // Placeholder state
  const [overrideJustification, setOverrideJustification] = useState(''); // Placeholder state
  
  const dummyAuditLog = [ /* Kept for UI structure, replace with real data if needed */
    { timestamp: new Date().toLocaleString(), action: 'Page Loaded/Data Queried', user: 'System', oldValue: 'N/A', newValue: 'Loaded', justification: `Details for ${routeMerchantId}` },
  ];

  useEffect(() => {
    const fetchMerchantTransactions = async () => {
      if (!routeMerchantId) {
        setError("No merchant ID provided in URL.");
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      setError(null);
      
      const fetchUrl = `${APPS_SCRIPT_URL}?merchantIdField=${MERCHANT_ID_FIELD_IN_GSHEET}&merchantIdValue=${encodeURIComponent(routeMerchantId)}`;

      try {
        const response = await fetch(fetchUrl);
        if (!response.ok) {
          let errorData = { error: `HTTP error! status: ${response.status}` };
          try { errorData = await response.json(); } catch (e) {/*ignore*/ }
          throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
        }
        const result = await response.json();

        if (result.data && result.data.length > 0) {
          const transactions = result.data.map(item => ({
            ...item,
            tpv: parseFloat(item.tpv) || 0,
            tpv_date: parseDate(item.tpv_date),
            event_date_onboarding: parseDate(item.event_date_onboarding),
          }));
          
          // Sort transactions by date to easily get the latest for primary record
          const sortedTransactions = [...transactions].sort((a,b) => (b.tpv_date || 0) - (a.tpv_date || 0));
          const primaryRecord = sortedTransactions[0] || transactions[0]; // Fallback if no dates
          
          setHistoricalTPV(transactions.map(t => ({ date: t.tpv_date, tpv: t.tpv })).filter(t => t.date).sort((a,b) => a.date - b.date));
          
          setMerchantDetails({
            id: primaryRecord[MERCHANT_ID_FIELD_IN_GSHEET] || routeMerchantId,
            name: primaryRecord.salesforce_merch_name || 'N/A',
            riskTag: 'Low', // As per requirement
            currency: primaryRecord.tpv_currency || 'USD',
            joinedDate: primaryRecord.event_date_onboarding,
            latest_onboarding_status: primaryRecord.latest_onboarding_status || 'Unknown',
            domain_name: primaryRecord.domain_name || 'N/A',
            merchant_country: primaryRecord.merchant_country || 'N/A',
          });

          if (primaryRecord.additional_info) {
            try {
              const parsedInfo = JSON.parse(primaryRecord.additional_info);
              setAdditionalInfoParsed(parsedInfo);
            } catch (e) {
              console.warn("Could not parse additional_info JSON:", primaryRecord.additional_info, e);
              setAdditionalInfoParsed({ error: "Additional info is not valid JSON or is malformed." });
            }
          } else {
            setAdditionalInfoParsed(null); // No additional info provided
          }
          setNewRiskTag('Low');

        } else if (result.message && (!result.data || result.data.length === 0)) {
            throw new Error(result.message);
        } else if (result.error) {
          throw new Error(`Error from Apps Script: ${result.error}`);
        } else {
          throw new Error(`Merchant with ID ${routeMerchantId} not found or no transaction data returned.`);
        }
      } catch (err) {
        console.error("Failed to fetch merchant detail:", err);
        setError(err.message || "An unknown error occurred while fetching merchant details.");
      } finally {
        setIsLoading(false);
      }
    };
    fetchMerchantTransactions();
  }, [routeMerchantId]);

  const getChartData = (transactions, numPeriods, periodType = 'months') => {
    if (!transactions || transactions.length === 0) return [];
    
    const chartDataMap = new Map();
    const today = new Date();
    today.setHours(23, 59, 59, 999); // Ensure current day's transactions are included
    let startDate;

    if (periodType === 'months') {
      startDate = new Date(today.getFullYear(), today.getMonth() - (numPeriods - 1), 1);
      startDate.setHours(0,0,0,0);
      transactions.forEach(t => {
        if (t.date && t.date >= startDate && t.date <= today) {
          const monthYear = `${t.date.getFullYear()}-${String(t.date.getMonth() + 1).padStart(2, '0')}`;
          chartDataMap.set(monthYear, (chartDataMap.get(monthYear) || 0) + t.tpv);
        }
      });
    } else if (periodType === 'weeks') {
        startDate = new Date(today);
        startDate.setDate(today.getDate() - (today.getDay() === 0 ? 6 : today.getDay() - 1) - (numPeriods - 1) * 7);
        startDate.setHours(0,0,0,0);
        transactions.forEach(t => {
            if (t.date && t.date >= startDate && t.date <= today) {
                const weekStart = new Date(t.date);
                weekStart.setDate(t.date.getDate() - (t.date.getDay() === 0 ? 6 : t.date.getDay() - 1));
                weekStart.setHours(0,0,0,0);
                const weekKey = `${weekStart.getFullYear()}-${String(weekStart.getMonth() + 1).padStart(2, '0')}-${String(weekStart.getDate()).padStart(2, '0')}`;
                chartDataMap.set(weekKey, (chartDataMap.get(weekKey) || 0) + t.tpv);
            }
        });
    }
    return Array.from(chartDataMap.entries())
      .map(([label, tpv]) => ({ label, tpv }))
      .sort((a, b) => a.label.localeCompare(b.label));
  };

  const last6MonthsTPV = useMemo(() => getChartData(historicalTPV, 6, 'months'), [historicalTPV]);
  const last6WeeksTPV = useMemo(() => getChartData(historicalTPV, 6, 'weeks'), [historicalTPV]);

  const handleApproveRecommendation = () => alert(`(Simulated) Approve Recommendation for ${merchantDetails?.name}`);
  const handleApplyOverride = (e) => { e.preventDefault(); alert(`(Simulated) Apply Override for ${merchantDetails?.name}`); };
  const handleChangeRiskTag = (e) => {
    e.preventDefault();
    setMerchantDetails(prev => ({ ...prev, riskTag: newRiskTag }));
    alert(`(Simulated UI Change) Risk Tag for ${merchantDetails?.name} set to ${newRiskTag}.`);
    setShowRiskModal(false);
  };
  
  const getRiskTagClass = (riskTag) => `risk-tag-${(riskTag || 'low').toLowerCase()}`;

  if (isLoading) return <div className="loading-message merchant-detail-page">Loading merchant details for "{routeMerchantId}"...</div>;
  if (error) return <div className="error-message-container merchant-detail-page"><h2>Error</h2><p>{error}</p><Link to="/dashboard" className="button-link">Back to Dashboard</Link></div>;
  if (!merchantDetails) return <div className="error-message-container merchant-detail-page"><h2>Merchant Not Found</h2><p>No data for merchant ID: {routeMerchantId}.</p><Link to="/dashboard" className="button-link">Back to Dashboard</Link></div>;

  return (
    <div className="merchant-detail-page">
      <div className="page-header">
        <Link to="/dashboard" className="back-link">&larr; Back to Dashboard</Link>
        <h2>Merchant: {merchantDetails.name} ({merchantDetails.id})</h2>
      </div>
      <div className="details-grid">
        <section className="detail-card info-card">
          <h3>Merchant Information</h3>
          <div className="info-grid">
            <p><strong>Merchant ID:</strong> {merchantDetails.id}</p>
            <p><strong>Salesforce Name:</strong> {merchantDetails.name}</p>
            <p><strong>Joined Date:</strong> {merchantDetails.joinedDate ? merchantDetails.joinedDate.toLocaleDateString() : 'N/A'}</p>
            <p><strong>Onboarding Status:</strong> {merchantDetails.latest_onboarding_status}</p>
            <p><strong>Domain:</strong> {merchantDetails.domain_name}</p>
            <p><strong>Country:</strong> {merchantDetails.merchant_country}</p>
            <p><strong>Risk Tag:</strong> <span className={`risk-tag ${getRiskTagClass(merchantDetails.riskTag)}`}>{merchantDetails.riskTag}</span></p>
            <p><strong>Current Applied Reserve (N/A):</strong> 0%</p>
          </div>
        </section>
        <section className="detail-card info-card">
          <h3>Reserve Configurations</h3>
          {additionalInfoParsed ? (
            additionalInfoParsed.error ? (<p>{additionalInfoParsed.error}</p>) : (
              <div className="info-grid">
                <p><strong>Rolling Reserve Config:</strong> {String(additionalInfoParsed.rolling_reserve_config !== undefined ? additionalInfoParsed.rolling_reserve_config : 'N/A')}</p>
                <p><strong>Upfront Reserve Config:</strong> {String(additionalInfoParsed.upfront_reserve_config !== undefined ? additionalInfoParsed.upfront_reserve_config : 'N/A')}</p>
                <p><strong>Negative Balance Recovery:</strong> {String(additionalInfoParsed.negative_balance_recovery_config !== undefined ? additionalInfoParsed.negative_balance_recovery_config : 'N/A')}</p>
                <p><strong>Allow Refund (Insufficient Balance):</strong> {additionalInfoParsed.allow_refund_for_insufficient_balance === false ? 'False' : (additionalInfoParsed.allow_refund_for_insufficient_balance ? 'True' : 'N/A')}</p>
              </div>
            )
          ) : (<p>No `additional_info` provided or it's empty.</p>)}
        </section>
        <section className="detail-card history-card full-width-card">
          <h3>TPV Trends (Data - Charts to be implemented)</h3>
          <h4>Last 6 Months TPV</h4>
          {last6MonthsTPV.length > 0 ? last6MonthsTPV.map(item => <p key={item.label}>{item.label}: ${item.tpv.toLocaleString(undefined, {minimumFractionDigits:2, maximumFractionDigits:2})}</p>) : <p>No TPV data for the last 6 months.</p>}
          <h4 style={{marginTop: '20px'}}>Last 6 Weeks TPV</h4>
          {last6WeeksTPV.length > 0 ? last6WeeksTPV.map(item => <p key={item.label}>Week of {item.label}: ${item.tpv.toLocaleString(undefined, {minimumFractionDigits:2, maximumFractionDigits:2})}</p>) : <p>No TPV data for the last 6 weeks.</p>}
        </section>
      </div>
      {/* Modal for changing risk tag (UI only) */}
      {showRiskModal && (
            <div className="modal-overlay">
              <div className="modal-content risk-modal">
                <h3>Change Risk Tag for {merchantDetails?.name} (UI Only)</h3>
                <form onSubmit={handleChangeRiskTag}>
                  <div className="form-group"><label>Current Tag:</label><input type="text" value={merchantDetails?.riskTag} disabled /></div>
                  <div className="form-group"><label htmlFor="newRiskTagModal">New Tag:</label><select id="newRiskTagModal" value={newRiskTag} onChange={(e) => setNewRiskTag(e.target.value)}>{riskCategories.map(cat=><option key={cat} value={cat}>{cat}</option>)}</select></div>
                  <div className="form-group"><label htmlFor="riskChangeJustificationModal">Justification:</label><textarea id="riskChangeJustificationModal" value={riskChangeJustification} onChange={(e) => setRiskChangeJustification(e.target.value)} rows="3" required/></div>
                  <div className="modal-actions"><button type="submit" className="action-button approve-button">Save Change</button><button type="button" onClick={() => setShowRiskModal(false)} className="action-button cancel-button">Cancel</button></div>
                </form>
              </div>
            </div>
          )}
    </div>
  );
}
export default MerchantDetailPage;