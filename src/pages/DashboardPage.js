import React, { useState, useEffect, useMemo } from 'react';
import './DashboardPage.css';
import { Link } from 'react-router-dom';
import BarChart from '../components/Charts/BarChart'; // Ensure this path is correct

// Dummy data is used for a stable, functional UI
const initialDummyMerchants = [
  { id: 'MERCH001', name: 'Biz One Inc.', riskTag: 'High', tpv: 150000, currentReservePercent: 20, recommendedReservePercent: 22, overrideActive: false, lastCalculated: '2025-06-04' },
  { id: 'MERCH002', name: 'Innovate Solutions', riskTag: 'Medium', tpv: 75000, currentReservePercent: 10, recommendedReservePercent: 10, overrideActive: true, lastCalculated: '2025-06-04' },
  { id: 'MERCH003', name: 'Alpha Goods', riskTag: 'Low', tpv: 250000, currentReservePercent: 5, recommendedReservePercent: 5, overrideActive: false, lastCalculated: '2025-06-04' },
  { id: 'MERCH004', name: 'Beta Retail', riskTag: 'Medium', tpv: 90000, currentReservePercent: 12, recommendedReservePercent: 15, overrideActive: false, lastCalculated: '2025-06-04' },
  { id: 'MERCH005', name: 'Gamma Services', riskTag: 'High', tpv: 12000, currentReservePercent: 25, recommendedReservePercent: 25, overrideActive: false, lastCalculated: '2025-06-04' },
  { id: 'MERCH006', name: 'Zeta Corp', riskTag: 'Low', tpv: 300000, currentReservePercent: 5, recommendedReservePercent: 5, overrideActive: false, lastCalculated: '2025-06-03' },
  { id: 'MERCH007', name: 'Omega LLC', riskTag: 'Low', tpv: 180000, currentReservePercent: 5, recommendedReservePercent: 5, overrideActive: false, lastCalculated: '2025-06-03' },
  { id: 'MERCH008', name: 'Kappa Co.', riskTag: 'Medium', tpv: 65000, currentReservePercent: 10, recommendedReservePercent: 10, overrideActive: false, lastCalculated: '2025-06-04' },
];

function DashboardPage() {
  const [displayedMerchants, setDisplayedMerchants] = useState(initialDummyMerchants);

  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [riskFilter, setRiskFilter] = useState('All');
  const [overrideFilter, setOverrideFilter] = useState('All');

  // Memoize summary metrics so they are calculated only once
  const summaryData = useMemo(() => {
    return {
      totalMerchants: initialDummyMerchants.length,
      totalTPV: initialDummyMerchants.reduce((sum, m) => sum + m.tpv, 0),
      highRiskCount: initialDummyMerchants.filter(m => m.riskTag === 'High').length,
      overridesActive: initialDummyMerchants.filter(m => m.overrideActive).length,
      merchantsByRisk: initialDummyMerchants.reduce((acc, m) => {
        acc[m.riskTag] = (acc[m.riskTag] || 0) + 1;
        return acc;
      }, { High: 0, Medium: 0, Low: 0 }),
    };
  }, []);

  // useEffect hook for real-time filtering
  useEffect(() => {
    let filteredResults = initialDummyMerchants;

    // Apply search term filter
    if (searchTerm) {
      const lowerSearchTerm = searchTerm.toLowerCase();
      filteredResults = filteredResults.filter(merchant =>
        merchant.name.toLowerCase().includes(lowerSearchTerm) ||
        merchant.id.toLowerCase().includes(lowerSearchTerm)
      );
    }

    // Apply risk tag filter
    if (riskFilter !== 'All') {
      filteredResults = filteredResults.filter(merchant => merchant.riskTag === riskFilter);
    }

    // Apply override status filter
    if (overrideFilter !== 'All') {
      const isOverrideActive = overrideFilter === 'Yes';
      filteredResults = filteredResults.filter(merchant => merchant.overrideActive === isOverrideActive);
    }

    setDisplayedMerchants(filteredResults);
  }, [searchTerm, riskFilter, overrideFilter]);


  const getRiskTagClass = (riskTag) => {
    switch (riskTag.toLowerCase()) {
      case 'high': return 'risk-tag-high';
      case 'medium': return 'risk-tag-medium';
      case 'low': return 'risk-tag-low';
      default: return '';
    }
  };

  // Data and Options for the Risk Breakdown Bar Chart
  const riskChartData = {
    labels: [''],
    datasets: [
      {
        label: 'Low Risk', data: [summaryData.merchantsByRisk.Low],
        backgroundColor: 'rgba(46, 204, 113, 0.8)', borderWidth: 1,
      },
      {
        label: 'Medium Risk', data: [summaryData.merchantsByRisk.Medium],
        backgroundColor: 'rgba(243, 156, 18, 0.8)', borderWidth: 1,
      },
      {
        label: 'High Risk', data: [summaryData.merchantsByRisk.High],
        backgroundColor: 'rgba(231, 76, 60, 0.8)', borderWidth: 1,
      },
    ],
  };
  const riskChartOptions = {
    indexAxis: 'y', responsive: true, maintainAspectRatio: false,
    plugins: {
      title: { display: false },
      legend: { display: true, position: 'bottom', labels: { boxWidth: 20, padding: 15, font: {size: 11} } },
      tooltip: { enabled: true }
    },
    scales: {
      x: { stacked: true, grid: { display: false }, ticks: { font: { size: 10 } } },
      y: { stacked: true, grid: { display: false }, ticks: { display: false } },
    },
  };

  return (
    <div className="dashboard-page">
      <section className="summary-metrics-five-col">
        <div className="metric-card">
          <h4>Total Merchants</h4>
          <p>{summaryData.totalMerchants}</p>
        </div>
        <div className="metric-card">
          <h4>Total TPV (Month)</h4>
          <p>${summaryData.totalTPV.toLocaleString()}</p>
        </div>
        <div className="metric-card">
          <h4>High-Risk Merchants</h4>
          <p>{summaryData.highRiskCount}</p>
        </div>
        <div className="metric-card">
          <h4>Overrides Active</h4>
          <p>{summaryData.overridesActive}</p>
        </div>
        <div className="metric-card chart-metric-card">
          <h4>Risk Breakdown</h4>
          <div className="chart-wrapper-risk">
            <BarChart chartData={riskChartData} chartOptions={riskChartOptions} />
          </div>
        </div>
      </section>

      <section className="filters-section card">
        <div className="filter-group">
          <label htmlFor="searchMerchant">Search Merchant ID/Name:</label>
          <input 
            type="text" id="searchMerchant" placeholder="Search..."
            value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} 
          />
        </div>
        <div className="filter-group">
          <label htmlFor="filterRisk">Filter by Risk:</label>
          <select id="filterRisk" value={riskFilter} onChange={(e) => setRiskFilter(e.target.value)}>
            <option value="All">All Risks</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
          </select>
        </div>
        <div className="filter-group">
          <label htmlFor="filterOverride">Filter by Override:</label>
          <select id="filterOverride" value={overrideFilter} onChange={(e) => setOverrideFilter(e.target.value)}>
            <option value="All">All</option>
            <option value="Yes">Yes</option>
            <option value="No">No</option>
          </select>
        </div>
      </section>

      <section className="merchant-table-section card">
        <h3>Merchants Overview</h3>
        <div className="table-responsive">
          <table className="merchant-table">
            <thead>
              <tr>
                <th>Merchant ID</th><th>Name</th><th>Risk Tag</th><th>TPV ($)</th><th>Applied %</th><th>Rec. %</th><th>Override</th><th>Last Calc.</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {displayedMerchants.length > 0 ? (
                displayedMerchants.map((merchant) => (
                  <tr key={merchant.id}>
                    <td><Link to={`/merchant/${merchant.id}`} className="merchant-link">{merchant.id}</Link></td>
                    <td>{merchant.name}</td><td><span className={`risk-tag ${getRiskTagClass(merchant.riskTag)}`}>{merchant.riskTag}</span></td>
                    <td>{merchant.tpv.toLocaleString()}</td><td>{merchant.currentReservePercent}%</td><td>{merchant.recommendedReservePercent}%</td>
                    <td>{merchant.overrideActive ? 'Yes' : 'No'}</td><td>{merchant.lastCalculated}</td>
                    <td><Link to={`/merchant/${merchant.id}`} className="action-button view-details">View</Link></td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan="9" className="no-data-message">No merchants match the current filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default DashboardPage;