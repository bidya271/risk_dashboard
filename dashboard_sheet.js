
import React, { useState, useEffect, useMemo } from 'react';
import './DashboardPage.css';
import { Link } from 'react-router-dom';

// YOUR DEPLOYED APPS SCRIPT URL
const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyk4N-WD5evF1WGs_do9l7ZvKJDv5jkbTuV9sJWGCtvNBc2a8bCDxY5G7LDctJWNbWI/exec';
const MERCHANT_ID_FIELD_IN_GSHEET = 'adyen_merchant_id';
const ROWS_PER_PAGE = 50; // Adjust as needed for pagination

// Helper to parse dates consistently
const parseDate = (dateString) => {
    if (!dateString) return null;
    const date = new Date(dateString);
    return isNaN(date.getTime()) ? null : date;
};

function DashboardPage() {
  const [allFetchedRawData, setAllFetchedRawData] = useState([]); // Stores all raw rows from current API call (could be a page)
  const [displayedMerchants, setDisplayedMerchants] = useState([]); // For the aggregated table
  
  const [summaryData, setSummaryData] = useState({
    totalDistinctMerchants: 0, // Global count from Apps Script
    totalTPV: 0,               // Global sum from Apps Script
    last12MonthsTPV: [],
  });
  
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [currentPage, setCurrentPage] = useState(0);
  const [totalRecordsInSheet, setTotalRecordsInSheet] = useState(0); // Total for pagination

  const [searchTerm, setSearchTerm] = useState('');
  const [onboardingStatusFilter, setOnboardingStatusFilter] = useState('All');
  const [uniqueOnboardingStatuses, setUniqueOnboardingStatuses] = useState([]);

  // Fetch paginated data and global totals
  useEffect(() => {
    const fetchMerchantPageData = async () => {
      setIsLoading(true);
      setError(null);
      
      const offset = currentPage * ROWS_PER_PAGE;
      const fetchUrl = `${APPS_SCRIPT_URL}?limit=${ROWS_PER_PAGE}&offset=${offset}`;

      try {
        const response = await fetch(fetchUrl);
        if (!response.ok) {
          let errorData = { error: `HTTP error! status: ${response.status}` };
          try { errorData = await response.json(); } catch (e) {/*ignore*/ }
          throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
        }
        const result = await response.json();

        if (result.data) {
          const rawPageData = result.data.map((item, index) => ({
            ...item,
            // Ensure key fields are consistently named and typed from GSheet
            adyen_merchant_id: item.adyen_merchant_id || `UNKNOWN_ID_PAGE_${currentPage}_ROW_${index}`,
            salesforce_merch_name: item.salesforce_merch_name || 'N/A',
            tpv: parseFloat(item.tpv) || 0,
            tpv_date: parseDate(item.tpv_date),
            latest_onboarding_status: item.latest_onboarding_status || 'Unknown',
            tpv_currency: item.tpv_currency || 'USD',
          }));
          setAllFetchedRawData(rawPageData); // Store current page's raw data
          
          // Set totals and record counts from the first fetch, or if they haven't been set yet
          // Apps Script now provides these global totals
          if (currentPage === 0 || totalRecordsInSheet === 0) {
            setTotalRecordsInSheet(result.totalRecordsInSheet || 0);
            setSummaryData(prev => ({
                ...prev,
                totalDistinctMerchants: result.totalDistinctMerchants || 0,
                totalTPV: result.overallTotalTPV || 0,
            }));
          }
          
          // Extract unique onboarding statuses for the filter (can be improved)
          // This will only get statuses from the current page of data.
          // For a complete list, an initial call for all distinct statuses might be needed.
          if (currentPage === 0 && rawPageData.length > 0) {
            const statuses = [...new Set(rawPageData.map(item => item.latest_onboarding_status))].sort();
            setUniqueOnboardingStatuses(statuses);
          }

        } else if (result.error) {
          throw new Error(`Error from Apps Script: ${result.error}`);
        } else {
          setAllFetchedRawData([]);
          if (result.message) { setError(result.message); }
        }
      } catch (err) {
        console.error("Failed to fetch merchant page data:", err);
        setError(err.message || "An unknown error occurred.");
        setAllFetchedRawData([]);
      } finally {
        setIsLoading(false);
      }
    };
    fetchMerchantPageData();
  }, [currentPage]); // Re-fetch only when currentPage changes

  // Process data for display (filtering and aggregation)
  // This will now operate on the `allFetchedRawData` which is a single page.
  // For global filtering/aggregation, Python backend is the way.
  useEffect(() => {
    let dataToProcess = allFetchedRawData;

    // Apply client-side filters to the current page's raw data
    if (onboardingStatusFilter !== 'All') {
      dataToProcess = dataToProcess.filter(m => m.latest_onboarding_status === onboardingStatusFilter);
    }
    if (searchTerm) {
      const lowerSearchTerm = searchTerm.toLowerCase();
      dataToProcess = dataToProcess.filter(m => 
        (m.adyen_merchant_id && m.adyen_merchant_id.toLowerCase().includes(lowerSearchTerm)) ||
        (m.salesforce_merch_name && m.salesforce_merch_name.toLowerCase().includes(lowerSearchTerm))
      );
    }
    
    // Aggregate the filtered page data by adyen_merchant_id
    const merchantsMap = new Map();
    dataToProcess.forEach(item => {
      const merchantId = item.adyen_merchant_id;
      if (!merchantsMap.has(merchantId)) {
        merchantsMap.set(merchantId, {
          id: merchantId,
          name: item.salesforce_merch_name, // Use the name from this record
          riskTag: 'Low', // As per requirement
          tpvSum: 0,
          maxTpvDate: null,
          currency: item.tpv_currency,
          latest_onboarding_status: item.latest_onboarding_status, // Display this status
        });
      }
      const existing = merchantsMap.get(merchantId);
      existing.tpvSum += item.tpv;
      if (item.tpv_date && (!existing.maxTpvDate || item.tpv_date > existing.maxTpvDate)) {
        existing.maxTpvDate = item.tpv_date;
        // If multiple records for the same merchant on the page, update name/status if desired based on latest record
        existing.name = item.salesforce_merch_name;
        existing.latest_onboarding_status = item.latest_onboarding_status;
      }
    });
    setDisplayedMerchants(Array.from(merchantsMap.values()));

    // Last 12 Months TPV Trend - This still requires access to more data than a single page
    // For a truly accurate trend, this calculation should ideally be done by a backend
    // or by fetching a larger dataset specifically for this chart.
    // For now, let's show a message or calculate based on whatever data `allFetchedRawData` might contain.
    if (allFetchedRawData.length > 0) {
        const twelveMonthsTPV = {};
        const today = new Date();
        const twelveMonthsAgo = new Date(today.getFullYear() - 1, today.getMonth(), today.getDate());
        allFetchedRawData.forEach(m => {
            if (m.tpv_date && m.tpv_date >= twelveMonthsAgo && m.tpv_date <= today) {
                const monthYear = `${m.tpv_date.getFullYear()}-${String(m.tpv_date.getMonth() + 1).padStart(2, '0')}`;
                twelveMonthsTPV[monthYear] = (twelveMonthsTPV[monthYear] || 0) + m.tpv;
            }
        });
        const last12MonthsTPVData = Object.entries(twelveMonthsTPV)
            .map(([month, tpv]) => ({ month, tpv }))
            .sort((a, b) => a.month.localeCompare(b.month));
        setSummaryData(prev => ({...prev, last12MonthsTPV: last12MonthsTPVData}));
    }


  }, [allFetchedRawData, searchTerm, onboardingStatusFilter]);


  const totalPages = Math.ceil(totalRecordsInSheet / ROWS_PER_PAGE);

  const handlePrevPage = () => setCurrentPage(prev => Math.max(0, prev - 1));
  const handleNextPage = () => setCurrentPage(prev => Math.min(totalPages - 1, prev + 1));
  const getRiskTagClass = (riskTag) => "risk-tag-low";

  if (isLoading && currentPage === 0) { // Show initial loading message only for the very first load
    return <div className="loading-message dashboard-page">Loading dashboard data from Google Sheet...</div>;
  }
  // Show error if it occurred during initial load, subsequent page load errors might be handled differently or just show no data
  if (error && currentPage === 0 && displayedMerchants.length === 0) { 
    return <div className="error-message-container dashboard-page">Error loading data: {error}</div>;
  }

  return (
    <div className="dashboard-page">
      <section className="summary-metrics">
        <div className="metric-card"><h4>Total Merchants (Overall)</h4><p>{summaryData.totalDistinctMerchants.toLocaleString()}</p></div>
        <div className="metric-card"><h4>Total TPV (Overall)</h4><p>${summaryData.totalTPV.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</p></div>
      </section>
      
      <section className="card">
        <h3>Last 12 Months TPV Trend (Based on current data view)</h3>
        {summaryData.last12MonthsTPV.length > 0 ? (
          <div className="tpv-trend-data">
            {summaryData.last12MonthsTPV.map(item => (
              <p key={item.month}><strong>{item.month}:</strong> ${item.tpv.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</p>
            ))}
          </div>
        ) : (<p>TPV data for the last 12 months not available or not processed from current view.</p>)}
      </section>

      <section className="filters-section card">
         <div className="filter-group">
            <label htmlFor="searchMerchant">Search (Current Page):</label>
            <input type="text" id="searchMerchant" placeholder="Search ID/Name..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
        </div>
        <div className="filter-group">
            <label htmlFor="filterOnboardingStatus">Onboarding Status (Current Page):</label>
            <select id="filterOnboardingStatus" value={onboardingStatusFilter} onChange={(e) => setOnboardingStatusFilter(e.target.value)}>
                <option value="All">All Statuses</option>
                {uniqueOnboardingStatuses.map(status => (<option key={status} value={status}>{status}</option>))}
            </select>
        </div>
      </section>

      <section className="merchant-table-section card">
        <h3>Merchants Overview (Page {currentPage + 1} of {totalPages > 0 ? totalPages : 1})</h3>
        <div className="table-responsive">
          <table className="merchant-table">
            <thead>
              <tr>
                <th>Merchant ID</th>
                <th>Salesforce Name</th>
                <th>Onboarding Status</th>
                <th>Risk Tag</th>
                <th>Agg. TPV (on page)</th>
                <th>Currency</th>
                <th>Latest TPV Date (on page)</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && currentPage > 0 && <tr><td colSpan="8" className="loading-message">Loading page data...</td></tr>}
              {!isLoading && displayedMerchants.length > 0 ? (
                displayedMerchants.map((merchant) => (
                  <tr key={merchant.id}>
                    <td><Link to={`/merchant/${merchant.id}`} className="merchant-link">{merchant.id}</Link></td>
                    <td>{merchant.name}</td>
                    <td>{merchant.latest_onboarding_status}</td>
                    <td><span className={`risk-tag ${getRiskTagClass(merchant.riskTag)}`}>{merchant.riskTag}</span></td>
                    <td>{merchant.tpvSum.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td>
                    <td>{merchant.currency}</td>
                    <td>{merchant.maxTpvDate ? merchant.maxTpvDate.toLocaleDateString() : 'N/A'}</td>
                    <td><Link to={`/merchant/${merchant.id}`} className="action-button view-details">View Details</Link></td>
                  </tr>
                ))
              ) : (
                !isLoading && <tr><td colSpan="8" className="no-data-message">No merchants found for current page/filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="pagination">
          <button onClick={handlePrevPage} disabled={currentPage === 0 || isLoading}>
            &laquo; Previous
          </button>
          <span>Page {currentPage + 1} of {totalPages > 0 ? totalPages : 1} (Total Records in Sheet: {totalRecordsInSheet})</span>
          <button onClick={handleNextPage} disabled={currentPage >= totalPages - 1 || isLoading || (totalPages === 0 && totalRecordsInSheet > 0) /*Handles case where totalPages isn't updated yet*/ }>
            Next &raquo;
          </button>
        </div>
      </section>
    </div>
  );
}
export default DashboardPage;