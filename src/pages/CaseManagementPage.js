// src/pages/CaseManagementPage.js - Modern Operations-Focused Case Management
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import './CaseManagementPage.css';

const CaseManagementPage = () => {
  const [cases, setCases] = useState([]);
  const [filteredCases, setFilteredCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCase, setSelectedCase] = useState(null);
  const [showCaseDetail, setShowCaseDetail] = useState(false);
  const [viewMode, setViewMode] = useState('tile'); // 'tile' or 'list'
  
  // Filters
  const [statusFilter, setStatusFilter] = useState('Open');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');

  // Summary stats
  const [summary, setSummary] = useState({
    totalCases: 0,
    openCases: 0,
    highPriority: 0,
    casesByType: [],
    casesByStatus: []
  });

  const API_BASE = 'http://localhost:3001/api';

  useEffect(() => {
    fetchCases();
    fetchSummary();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [cases, statusFilter, priorityFilter, typeFilter, searchTerm]);

  const fetchCases = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE}/cases`);
      const data = await response.json();
      setCases(data);
    } catch (error) {
      console.error('Error fetching cases:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSummary = async () => {
    try {
      const response = await fetch(`${API_BASE}/dashboard/summary`);
      const data = await response.json();
      setSummary(data);
    } catch (error) {
      console.error('Error fetching summary:', error);
    }
  };

  const applyFilters = () => {
    let filtered = cases;

    if (statusFilter !== 'All') {
      filtered = filtered.filter(c => c.status === statusFilter);
    }
    if (priorityFilter !== 'All') {
      filtered = filtered.filter(c => c.priority === priorityFilter);
    }
    if (typeFilter !== 'All') {
      filtered = filtered.filter(c => c.case_type === typeFilter);
    }
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(c => 
        c.customer_id.toLowerCase().includes(term) ||
        c.customer_name.toLowerCase().includes(term)
      );
    }

    setFilteredCases(filtered);
  };

  const quickAction = async (caseId, actionType, actionDetails) => {
    try {
      // Add action log
      await fetch(`${API_BASE}/cases/${caseId}/actions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action_type: actionType,
          action_details: actionDetails,
          performed_by: 'Operations Team'
        })
      });

      // Update case status based on action
      const statusUpdate = actionType === 'payout_blocked' ? 'In Progress' : 
                          actionType === 'reserves_frozen' ? 'In Progress' :
                          actionType === 'case_resolved' ? 'Closed' : 'In Progress';

      await fetch(`${API_BASE}/cases/${caseId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: statusUpdate,
          priority: cases.find(c => c.id === caseId)?.priority,
          assigned_to: cases.find(c => c.id === caseId)?.assigned_to,
          notes: cases.find(c => c.id === caseId)?.notes
        })
      });

      fetchCases();
      fetchSummary();
    } catch (error) {
      console.error('Error performing quick action:', error);
    }
  };

  const fetchCaseDetail = async (caseId) => {
    try {
      const response = await fetch(`${API_BASE}/cases/${caseId}`);
      const data = await response.json();
      setSelectedCase(data);
    } catch (error) {
      console.error('Error fetching case detail:', error);
    }
  };

  const openCaseDetail = (caseItem) => {
    fetchCaseDetail(caseItem.id);
    setShowCaseDetail(true);
  };

  const getRiskLevel = (caseItem) => {
    const riskFactors = [];
    if (caseItem.chargeback_rate >= 2.0) riskFactors.push('HIGH_CB');
    if (caseItem.refund_rate >= 10.0) riskFactors.push('HIGH_RF');
    if (caseItem.risk_score >= 80) riskFactors.push('HIGH_RISK');
    if (caseItem.tpv >= 300000) riskFactors.push('HIGH_TPV');
    if ((caseItem.reserve_balance || 0) < 0) riskFactors.push('NEGATIVE_RESERVE');
    if ((caseItem.reserve_health || 100) < 15) riskFactors.push('LOW_COVERAGE');
    
    return riskFactors.length >= 3 ? 'CRITICAL' : 
           riskFactors.length >= 2 ? 'HIGH' : 
           riskFactors.length >= 1 ? 'MEDIUM' : 'LOW';
  };

  const formatCurrency = (amount) => {
    if (amount === null || amount === undefined) return 'N/A';
    if (amount < 0) return `-$${Math.abs(amount).toLocaleString()}`;
    return `$${amount.toLocaleString()}`;
  };

  const formatPercent = (value) => {
    return value ? `${value.toFixed(2)}%` : 'N/A';
  };

  if (loading) {
    return <div className="loading">Loading cases...</div>;
  }

  return (
    <div className="case-management-modern">
      {/* Header */}
      <div className="page-header">
        <div className="header-title">
          <h1>Case Management</h1>
          <p>Operations Dashboard for Risk & Payment Actions</p>
        </div>
        <div className="header-actions">
          <div className="view-toggle">
            <button 
              className={`view-btn ${viewMode === 'tile' ? 'active' : ''}`}
              onClick={() => setViewMode('tile')}
            >
              Tiles
            </button>
            <button 
              className={`view-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
            >
              List
            </button>
          </div>
          <button onClick={fetchCases} className="btn-refresh">
            Refresh
          </button>
        </div>
      </div>

      {/* KPI Dashboard */}
      <div className="kpi-dashboard">
        <div className="kpi-card urgent">
          <div className="kpi-content">
            <div className="kpi-number">{summary.highPriority?.count || 0}</div>
            <div className="kpi-label">Urgent Cases</div>
          </div>
        </div>
        <div className="kpi-card open">
          <div className="kpi-content">
            <div className="kpi-number">{summary.openCases?.count || 0}</div>
            <div className="kpi-label">Open Cases</div>
          </div>
        </div>
        <div className="kpi-card total">
          <div className="kpi-content">
            <div className="kpi-number">{summary.totalCases?.count || 0}</div>
            <div className="kpi-label">Total Cases</div>
          </div>
        </div>
        <div className="kpi-card active">
          <div className="kpi-content">
            <div className="kpi-number">{filteredCases.length}</div>
            <div className="kpi-label">Filtered Results</div>
          </div>
        </div>
      </div>

      {/* Smart Filters */}
      <div className="smart-filters">
        <div className="filter-row">
          <div className="search-box">
            <input
              type="text"
              placeholder="Search customers..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="filter-pills">
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="All">All Status</option>
              <option value="Open">Open</option>
              <option value="In Progress">In Progress</option>
              <option value="Closed">Closed</option>
            </select>
            <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
              <option value="All">All Priority</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
            <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
              <option value="All">All Types</option>
              <option value="chargeback_rate">Chargebacks</option>
              <option value="refund_rate">Refunds</option>
              <option value="tpv_spike">TPV Spikes</option>
              <option value="risk_score">Risk Score</option>
              <option value="negative_reserve">Negative Reserve</option>
              <option value="reserve_deficit">Reserve Deficit</option>
            </select>
          </div>
        </div>
      </div>

      {/* Cases Display */}
      {viewMode === 'tile' ? (
        <div className="cases-grid">
          {filteredCases.map(caseItem => (
            <CaseCard 
              key={caseItem.id} 
              caseItem={caseItem} 
              onOpenDetail={openCaseDetail}
              onQuickAction={quickAction}
              getRiskLevel={getRiskLevel}
              formatCurrency={formatCurrency}
              formatPercent={formatPercent}
            />
          ))}
          {filteredCases.length === 0 && (
            <div className="no-cases">
              <div className="no-cases-icon">✓</div>
              <h3>No cases found</h3>
              <p>All clear! No cases match your current filters.</p>
            </div>
          )}
        </div>
      ) : (
        <CasesList 
          cases={filteredCases}
          onOpenDetail={openCaseDetail}
          onQuickAction={quickAction}
          getRiskLevel={getRiskLevel}
          formatCurrency={formatCurrency}
          formatPercent={formatPercent}
        />
      )}

      {/* Case Detail Modal */}
      {showCaseDetail && selectedCase && (
        <ModernCaseModal
          caseData={selectedCase}
          onClose={() => setShowCaseDetail(false)}
          onQuickAction={quickAction}
          getRiskLevel={getRiskLevel}
          formatCurrency={formatCurrency}
          formatPercent={formatPercent}
        />
      )}
    </div>
  );
};

// Cases List Component (Table View)
const CasesList = ({ cases, onOpenDetail, onQuickAction, getRiskLevel, formatCurrency, formatPercent }) => {
  if (cases.length === 0) {
    return (
      <div className="no-cases">
        <div className="no-cases-icon">✓</div>
        <h3>No cases found</h3>
        <p>All clear! No cases match your current filters.</p>
      </div>
    );
  }

  return (
    <div className="cases-list">
      <table className="cases-table">
        <thead>
          <tr>
            <th>Case ID</th>
            <th>Customer</th>
            <th>Risk Level</th>
            <th>Type</th>
            <th>TPV</th>
            <th>Reserve Balance</th>
            <th>CB Rate</th>
            <th>Reserve Health</th>
            <th>Issue</th>
            <th>Age</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {cases.map(caseItem => {
            const riskLevel = getRiskLevel(caseItem);
            const age = Math.floor((new Date() - new Date(caseItem.created_at)) / (1000 * 60 * 60 * 24));
            
            return (
              <tr key={caseItem.id} className={`case-row ${riskLevel.toLowerCase()}-risk`}>
                <td>
                  <span className="case-id-badge">#{caseItem.id}</span>
                </td>
                <td>
                  <div className="customer-cell">
                    <div className="customer-name">{caseItem.customer_name}</div>
                    <div className="customer-id">{caseItem.customer_id}</div>
                  </div>
                </td>
                <td>
                  <span className={`risk-level-badge ${riskLevel.toLowerCase()}`}>
                    {riskLevel}
                  </span>
                </td>
                <td>{caseItem.case_type.replace('_', ' ')}</td>
                <td>{formatCurrency(caseItem.tpv)}</td>
                <td className={`${(caseItem.reserve_balance || 0) < 0 ? 'metric-critical' : ''}`}>
                  {formatCurrency(caseItem.reserve_balance)}
                </td>
                <td className="metric-critical">{formatPercent(caseItem.chargeback_rate)}</td>
                <td className={`${(caseItem.reserve_health || 0) < 15 ? 'metric-critical' : 'metric-warning'}`}>
                  {caseItem.reserve_health ? `${caseItem.reserve_health.toFixed(1)}%` : 'N/A'}
                </td>
                <td>
                  <div className="issue-cell">
                    <div className="issue-type">{caseItem.case_type.replace('_', ' ')}</div>
                    <div className="issue-desc">{caseItem.threshold_breached}</div>
                  </div>
                </td>
                <td>{age}d</td>
                <td>
                  <div className="table-actions">
                    <button 
                      className="btn-small block-payout"
                      onClick={() => onQuickAction(caseItem.id, 'payout_blocked', 'Payout blocked due to risk threshold breach')}
                      disabled={caseItem.status !== 'Open'}
                      title="Block Payout"
                    >
                      Block
                    </button>
                    {(caseItem.reserve_balance || 0) < 0 && (
                      <button 
                        className="btn-small freeze-reserves"
                        onClick={() => onQuickAction(caseItem.id, 'reserves_frozen', 'Reserve account frozen due to negative balance')}
                        disabled={caseItem.status !== 'Open'}
                        title="Freeze Reserves"
                      >
                        Freeze
                      </button>
                    )}
                    <Link 
                      to={`/merchant/${caseItem.customer_id}`} 
                      className="btn-small view-merchant"
                      title="View Merchant"
                    >
                      View
                    </Link>
                    <button 
                      onClick={() => onOpenDetail(caseItem)}
                      className="btn-small manage"
                      title="Manage Case"
                    >
                      Manage
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

// Modern Case Card Component
const CaseCard = ({ caseItem, onOpenDetail, onQuickAction, getRiskLevel, formatCurrency, formatPercent }) => {
  const riskLevel = getRiskLevel(caseItem);
  const age = Math.floor((new Date() - new Date(caseItem.created_at)) / (1000 * 60 * 60 * 24));

  return (
    <div className={`case-card ${riskLevel.toLowerCase()}-risk`}>
      <div className="case-card-header">
        <div className="case-id">#{caseItem.id}</div>
        <div className="case-age">{age}d old</div>
      </div>
      
      <div className="case-customer">
        <h3>{caseItem.customer_name}</h3>
        <span className="customer-id">{caseItem.customer_id}</span>
      </div>

      <div className="case-metrics">
        <div className="metric">
          <span className="metric-label">TPV</span>
          <span className="metric-value">{formatCurrency(caseItem.tpv)}</span>
        </div>
        <div className="metric">
          <span className="metric-label">Reserve Balance</span>
          <span className={`metric-value ${(caseItem.reserve_balance || 0) < 0 ? 'critical' : 'normal'}`}>
            {formatCurrency(caseItem.reserve_balance)}
          </span>
        </div>
        <div className="metric">
          <span className="metric-label">CB Rate</span>
          <span className="metric-value critical">{formatPercent(caseItem.chargeback_rate)}</span>
        </div>
        <div className="metric">
          <span className="metric-label">Reserve Health</span>
          <span className={`metric-value ${(caseItem.reserve_health || 0) < 15 ? 'critical' : 'warning'}`}>
            {caseItem.reserve_health ? `${caseItem.reserve_health.toFixed(1)}%` : 'N/A'}
          </span>
        </div>
      </div>

      <div className="case-issue">
        <div className="issue-type">{caseItem.case_type.replace('_', ' ')}</div>
        <div className="issue-description">{caseItem.threshold_breached}</div>
      </div>

      <div className="case-actions">
        <div className="quick-actions">
          <button 
            className="action-btn block-payout"
            onClick={() => onQuickAction(caseItem.id, 'payout_blocked', 'Payout blocked due to risk threshold breach')}
            disabled={caseItem.status !== 'Open'}
          >
            Block Payout
          </button>
          {(caseItem.reserve_balance || 0) < 0 ? (
            <button 
              className="action-btn freeze-reserves"
              onClick={() => onQuickAction(caseItem.id, 'reserves_frozen', 'Reserve account frozen due to negative balance')}
              disabled={caseItem.status !== 'Open'}
            >
              Freeze Reserves
            </button>
          ) : (
            <button 
              className="action-btn request-docs"
              onClick={() => onQuickAction(caseItem.id, 'documents_requested', 'Additional documentation requested from merchant')}
              disabled={caseItem.status !== 'Open'}
            >
              Request Docs
            </button>
          )}
        </div>
        <div className="detail-actions">
          <Link to={`/merchant/${caseItem.customer_id}`} className="btn-view-merchant">
            View Merchant
          </Link>
          <button onClick={() => onOpenDetail(caseItem)} className="btn-manage">
            Manage Case
          </button>
        </div>
      </div>
    </div>
  );
};

// Modern Case Detail Modal
const ModernCaseModal = ({ caseData, onClose, onQuickAction, getRiskLevel, formatCurrency, formatPercent }) => {
  const [actionType, setActionType] = useState('');
  const [actionDetails, setActionDetails] = useState('');

  const riskLevel = getRiskLevel(caseData);

  const handleAction = () => {
    if (actionType && actionDetails) {
      onQuickAction(caseData.id, actionType, actionDetails);
      setActionType('');
      setActionDetails('');
    }
  };

  return (
    <div className="modal-overlay modern" onClick={onClose}>
      <div className="modal-content modern" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header modern">
          <div className="modal-title">
            <h2>Case #{caseData.id} - {caseData.customer_name}</h2>
            <div className={`risk-badge ${riskLevel.toLowerCase()}`}>{riskLevel} RISK</div>
          </div>
          <button className="close-btn modern" onClick={onClose}>×</button>
        </div>
        
        <div className="modal-body modern">
          {/* Risk Overview */}
          <div className="risk-overview">
            <h3>Financial Risk Analysis</h3>
            <div className="risk-metrics-grid">
              <div className="risk-metric">
                <div className="risk-metric-label">Total Processing Volume</div>
                <div className="risk-metric-value large">{formatCurrency(caseData.tpv)}</div>
              </div>
              <div className="risk-metric">
                <div className="risk-metric-label">Transaction Count</div>
                <div className="risk-metric-value">{caseData.transaction_count?.toLocaleString() || 'N/A'}</div>
              </div>
              <div className={`risk-metric ${(caseData.reserve_balance || 0) < 0 ? 'critical' : ''}`}>
                <div className="risk-metric-label">Reserve Balance</div>
                <div className="risk-metric-value">{formatCurrency(caseData.reserve_balance)}</div>
                <div className="risk-threshold">{(caseData.reserve_balance || 0) < 0 ? 'NEGATIVE RESERVE' : 'Positive'}</div>
              </div>
              <div className={`risk-metric ${(caseData.reserve_health || 0) < 15 ? 'critical' : 'warning'}`}>
                <div className="risk-metric-label">Reserve Health Coverage</div>
                <div className="risk-metric-value">{caseData.reserve_health ? `${caseData.reserve_health.toFixed(1)}%` : 'N/A'}</div>
                <div className="risk-threshold">Target: >20%</div>
              </div>
              <div className="risk-metric critical">
                <div className="risk-metric-label">Chargeback Rate</div>
                <div className="risk-metric-value">{formatPercent(caseData.chargeback_rate)}</div>
                <div className="risk-threshold">Threshold: 2.0%</div>
              </div>
              <div className="risk-metric warning">
                <div className="risk-metric-label">Refund Rate</div>
                <div className="risk-metric-value">{formatPercent(caseData.refund_rate)}</div>
                <div className="risk-threshold">Threshold: 10.0%</div>
              </div>
              <div className="risk-metric">
                <div className="risk-metric-label">Recommended Reserve</div>
                <div className="risk-metric-value">{formatCurrency(caseData.recommended_reserve)}</div>
                <div className="risk-threshold">Current: {formatCurrency(caseData.current_reserve)}</div>
              </div>
              <div className="risk-metric">
                <div className="risk-metric-label">Risk Score</div>
                <div className="risk-metric-value">{caseData.risk_score || 'N/A'}</div>
                <div className="risk-threshold">Max: 100</div>
              </div>
            </div>
          </div>

          {/* Quick Actions Panel */}
          <div className="quick-actions-panel">
            <h3>Financial Operations Actions</h3>
            <div className="action-buttons-grid">
              <button 
                className="action-btn-large block-payout"
                onClick={() => onQuickAction(caseData.id, 'payout_blocked', 'Emergency payout block - financial risk threshold exceeded')}
              >
                Block All Payouts
              </button>
              <button 
                className="action-btn-large freeze-reserves"
                onClick={() => onQuickAction(caseData.id, 'reserves_frozen', 'Reserve account frozen due to negative balance')}
                disabled={(caseData.reserve_balance || 0) >= 0}
              >
                Freeze Reserves
              </button>
              <button 
                className="action-btn-large request-kyc"
                onClick={() => onQuickAction(caseData.id, 'kyc_review_requested', 'Enhanced KYC review initiated due to financial risk')}
              >
                Enhanced KYC
              </button>
              <Link 
                to={`/merchant/${caseData.customer_id}`} 
                className="action-btn-large view-dashboard"
              >
                View Executive Dashboard
              </Link>
            </div>
          </div>

          {/* Custom Action */}
          <div className="custom-action-panel">
            <h3>Custom Financial Action</h3>
            <div className="custom-action-form">
              <select 
                value={actionType} 
                onChange={(e) => setActionType(e.target.value)}
              >
                <option value="">Select action type...</option>
                <option value="reserve_adjustment">Reserve Adjustment</option>
                <option value="financial_review">Financial Review</option>
                <option value="credit_limit_change">Credit Limit Change</option>
                <option value="settlement_hold">Settlement Hold</option>
                <option value="compliance_escalation">Compliance Escalation</option>
                <option value="case_resolved">Case Resolved</option>
              </select>
              <textarea
                value={actionDetails}
                onChange={(e) => setActionDetails(e.target.value)}
                placeholder="Enter detailed action notes..."
                rows="3"
              />
              <button onClick={handleAction} className="btn-submit-action">
                Log Financial Action
              </button>
            </div>
          </div>

          {/* Action History */}
          <div className="action-history">
            <h3>Action Timeline</h3>
            {caseData.actions && caseData.actions.length > 0 ? (
              <div className="timeline">
                {caseData.actions.map(action => (
                  <div key={action.id} className="timeline-item">
                    <div className="timeline-marker"></div>
                    <div className="timeline-content">
                      <div className="timeline-header">
                        <strong>{action.action_type.replace('_', ' ')}</strong>
                        <span className="timeline-time">{new Date(action.created_at).toLocaleString()}</span>
                      </div>
                      <div className="timeline-details">{action.action_details}</div>
                      <div className="timeline-performer">by {action.performed_by}</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="no-actions">No actions recorded yet.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CaseManagementPage;
