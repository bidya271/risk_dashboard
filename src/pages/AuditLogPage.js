import React, { useState, useEffect } from 'react';
import './AuditLogPage.css';

// Dummy audit log data - in a real app, this would be fetched and paginated
const initialDummyAuditLogs = [
  { id: 'log001', timestamp: '2025-06-04 10:15 AM', merchantId: 'MERCH001', action: 'Risk Tag Changed', user: 'Admin', oldValue: 'Medium', newValue: 'High', justification: 'Increased chargeback ratio.' },
  { id: 'log002', timestamp: '2025-06-04 09:30 AM', merchantId: 'MERCH002', action: 'Override Applied', user: 'RiskAnalystX', oldValue: '10%', newValue: '12%', justification: 'Temporary adjustment for promotion.' },
  { id: 'log003', timestamp: '2025-06-03 05:00 PM', merchantId: null, action: 'Configuration Saved', user: 'Admin', oldValue: 'Low:5%,Med:10%,High:15%', newValue: 'Low:7%,Med:12%,High:20%', justification: 'System-wide update of reserve percentages.' },
  { id: 'log004', timestamp: '2025-06-03 11:00 AM', merchantId: 'MERCH005', action: 'Reserve Recommendation Approved', user: 'Admin', oldValue: 'N/A', newValue: '25%', justification: 'Approved system recommendation.' },
  { id: 'log005', timestamp: '2025-06-02 02:45 PM', merchantId: 'MERCH001', action: 'Login Successful', user: 'Admin', oldValue: '', newValue: '', justification: 'User authenticated.' },
  { id: 'log006', timestamp: '2025-06-02 01:20 PM', merchantId: 'MERCH003', action: 'Manual Review Flagged', user: 'System', oldValue: 'N/A', newValue: 'Flagged', justification: 'Unusual TPV pattern detected.' },
  { id: 'log007', timestamp: '2025-06-01 06:00 PM', merchantId: null, action: 'User Role Updated', user: 'SuperAdmin', oldValue: 'RiskAnalystX: Analyst', newValue: 'RiskAnalystX: Manager', justification: 'User promotion.' },
];


function AuditLogPage() {
  const [auditLogs, setAuditLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filter states
  const [filterUser, setFilterUser] = useState('');
  const [filterActionType, setFilterActionType] = useState('');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  const [filterMerchantId, setFilterMerchantId] = useState('');


  useEffect(() => {
    // Simulate fetching audit logs
    setIsLoading(true);
    setTimeout(() => {
      // In a real app, apply filters here on the backend or frontend
      let filteredLogs = initialDummyAuditLogs;

      if (filterUser) {
        filteredLogs = filteredLogs.filter(log => log.user.toLowerCase().includes(filterUser.toLowerCase()));
      }
      if (filterActionType) {
        filteredLogs = filteredLogs.filter(log => log.action.toLowerCase().includes(filterActionType.toLowerCase()));
      }
      if (filterMerchantId) {
        filteredLogs = filteredLogs.filter(log => log.merchantId && log.merchantId.toLowerCase().includes(filterMerchantId.toLowerCase()));
      }
      // Date filtering would be more complex, typically involving parsing dates and comparing
      // For this dummy setup, we'll skip implementing actual date range filtering in the frontend for brevity

      setAuditLogs(filteredLogs);
      setIsLoading(false);
    }, 500);
  }, [filterUser, filterActionType, filterDateFrom, filterDateTo, filterMerchantId]); // Re-fetch/filter when filters change

  const handleApplyFilters = () => {
    // The useEffect already handles re-filtering, so this button could just be for explicit trigger
    // or if filtering logic was more complex and not desired on every keystroke.
    // For now, we can just log or do nothing as useEffect handles it.
    console.log("Applying filters (useEffect handles actual filtering for this demo)");
  };

  const handleResetFilters = () => {
    setFilterUser('');
    setFilterActionType('');
    setFilterDateFrom('');
    setFilterDateTo('');
    setFilterMerchantId('');
    // useEffect will pick up these changes and re-filter to show all initial logs
  };


  return (
    <div className="audit-log-page">
      <div className="page-header-alt">
        <h2>Global Audit Logs</h2>
      </div>

      <section className="filters-section card audit-filters">
        <div className="filter-group">
          <label htmlFor="filterUser">User:</label>
          <input 
            type="text" 
            id="filterUser" 
            placeholder="e.g., Admin" 
            value={filterUser}
            onChange={(e) => setFilterUser(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label htmlFor="filterActionType">Action Type:</label>
          <input 
            type="text" 
            id="filterActionType" 
            placeholder="e.g., Override Applied" 
            value={filterActionType}
            onChange={(e) => setFilterActionType(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label htmlFor="filterMerchantId">Merchant ID:</label>
          <input 
            type="text" 
            id="filterMerchantId" 
            placeholder="e.g., MERCH001" 
            value={filterMerchantId}
            onChange={(e) => setFilterMerchantId(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label htmlFor="filterDateFrom">Date From:</label>
          <input 
            type="date" 
            id="filterDateFrom" 
            value={filterDateFrom}
            onChange={(e) => setFilterDateFrom(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label htmlFor="filterDateTo">Date To:</label>
          <input 
            type="date" 
            id="filterDateTo" 
            value={filterDateTo}
            onChange={(e) => setFilterDateTo(e.target.value)}
          />
        </div>
        <div className="filter-actions">
            <button onClick={handleApplyFilters} className="filter-button">Apply Filters</button>
            <button onClick={handleResetFilters} className="filter-button reset-button">Reset Filters</button>
        </div>
      </section>

      <section className="audit-table-section card">
        <h3>Log Entries</h3>
        {isLoading ? (
          <div className="loading-message">Loading audit logs...</div>
        ) : (
          <div className="table-responsive">
            <table className="audit-log-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Merchant ID</th>
                  <th>Action</th>
                  <th>User</th>
                  <th>Old Value</th>
                  <th>New Value</th>
                  <th>Justification</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.length > 0 ? (
                  auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td>{log.timestamp}</td>
                      <td>{log.merchantId || 'N/A'}</td>
                      <td>{log.action}</td>
                      <td>{log.user}</td>
                      <td>{log.oldValue || '-'}</td>
                      <td>{log.newValue || '-'}</td>
                      <td>{log.justification || '-'}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7" className="no-data-message">No audit logs found matching your criteria.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
        {/* Placeholder for Pagination */}
        {!isLoading && auditLogs.length > 0 && (
            <div className="pagination">
                <button disabled>&laquo; Prev</button>
                <span>Page 1 of X</span> {/* Needs real pagination logic */}
                <button disabled>Next &raquo;</button>
            </div>
        )}
      </section>
    </div>
  );
}

export default AuditLogPage;