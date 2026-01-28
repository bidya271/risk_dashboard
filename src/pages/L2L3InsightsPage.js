import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import BarChart from '../components/Charts/BarChart';
import './L2L3InsightsPage.css';

const L2L3InsightsPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [originalData, setOriginalData] = useState(null);
  const [processedData, setProcessedData] = useState(null);
  const [consolidatedMetrics, setConsolidatedMetrics] = useState(null);
  const [merchantMetrics, setMerchantMetrics] = useState(null);
  const [selectedMerchant, setSelectedMerchant] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [merchantSearchTerm, setMerchantSearchTerm] = useState('');
  const [showMerchantDropdown, setShowMerchantDropdown] = useState(false);
  const [refusalReasonAnalysis, setRefusalReasonAnalysis] = useState(null);
  const [warningReasonAnalysis, setWarningReasonAnalysis] = useState(null);
  const [l2NotEligibleAnalysis, setL2NotEligibleAnalysis] = useState(null);
  
  // Global filter states
  const [globalFilterMerchantId, setGlobalFilterMerchantId] = useState('');
  const [globalFilterCbSiteId, setGlobalFilterCbSiteId] = useState('');

  const extractMerchantId = (row) => row['Merchant ID'] ? String(row['Merchant ID']).trim() : '';

  useEffect(() => {
    if (originalData) return;
    try {
      const data = location.state?.processedData || JSON.parse(localStorage.getItem('l2l3ProcessedData') || 'null');
      if (data && Array.isArray(data) && data.length > 0) {
        setOriginalData(data);
        setProcessedData(data);
        calculateMetrics(data);
      }
    } catch (err) {
      console.error('Error loading processed data:', err);
    }
  }, []);

  // Apply global filter when filter values change
  useEffect(() => {
    if (!originalData) return;
    
    let filteredData = originalData;
    
    // Filter by Merchant ID
    if (globalFilterMerchantId.trim()) {
      const merchantIdFilter = globalFilterMerchantId.trim().toLowerCase();
      filteredData = filteredData.filter(row => {
        const mId = extractMerchantId(row).toLowerCase();
        return mId.includes(merchantIdFilter);
      });
    }
    
    // Filter by CB Site ID
    if (globalFilterCbSiteId.trim()) {
      const cbSiteFilter = globalFilterCbSiteId.trim().toLowerCase();
      filteredData = filteredData.filter(row => {
        const cbSite = String(row['cb_site'] || '').toLowerCase();
        return cbSite.includes(cbSiteFilter);
      });
    }
    
    setProcessedData(filteredData);
    calculateMetrics(filteredData);
  }, [globalFilterMerchantId, globalFilterCbSiteId, originalData]);

  const normalizeLevel = (level) => {
    if (!level) return '';
    const n = String(level).toLowerCase().trim();
    if (n.includes('level 3') || n.includes('l3') || n === '3') return 'l3';
    if (n.includes('level 2') || n.includes('l2') || n === '2') return 'l2';
    if (n.includes('level 1') || n.includes('l1') || n === '1') return 'l1';
    return '';
  };

  const calculateMetrics = (data) => {
    const c = {
      totalCardTxns: new Set(), visaSplit: new Set(), mcSplit: new Set(),
      visaEligibleL2: new Set(), visaApplicableL2: new Set(), visaEligibleL3: new Set(), visaApplicableL3: new Set(), visaL1: new Set(),
      mcEligibleL2: new Set(), mcApplicableL2: new Set(), mcEligibleL3: new Set(), mcApplicableL3: new Set(), mcL1: new Set(),
      visaDowngrades: new Set(), countPspReference: new Set(), totalICPercent: 0, validICPercentCount: 0
    };
    const merchantGroups = {};

    data.forEach(row => {
      const brand = String(row['Global Card Brand'] || '').toLowerCase();
      const eligibility = String(row['Eligibility Level'] || '').toLowerCase();
      const applied = String(row['Applied Level'] || '').toLowerCase();
      const interchange = String(row['Interchange Name'] || '').toUpperCase();
      const psp = row['Adyen PSP Reference'] || '';
      const cbTxn = row['CB Txn Id'] || '';
      const mId = extractMerchantId(row);
      const ic = parseFloat(row['IC%']) || 0;
      const icsf = String(row['ICSF'] || '').toLowerCase();
      const site = row['cb_site'] || '';

      if (cbTxn) c.totalCardTxns.add(cbTxn);
      if (psp) c.countPspReference.add(psp);
      if (!isNaN(ic) && ic !== 0) { c.totalICPercent += ic; c.validICPercentCount++; }

      const key = mId || site || psp || 'unknown';
      if (!merchantGroups[key]) {
        merchantGroups[key] = {
          merchantId: mId || site, cbSite: site, pspReference: psp,
          totalCardTxns: new Set(), visaSplit: new Set(), mcSplit: new Set(),
          visaEligibleL2: new Set(), visaApplicableL2: new Set(), visaEligibleL3: new Set(), visaApplicableL3: new Set(), visaL1: new Set(),
          mcEligibleL2: new Set(), mcApplicableL2: new Set(), mcEligibleL3: new Set(), mcApplicableL3: new Set(), mcL1: new Set(),
          visaDowngrades: new Set(), totalICPercent: 0, validICPercentCount: 0
        };
      }
      const m = merchantGroups[key];
      if (cbTxn) m.totalCardTxns.add(cbTxn);

      const nE = normalizeLevel(eligibility), nA = normalizeLevel(applied);
      const isL2ICSF = /lvl2|data rate ii|level2|level 2|product 2|product2|prd2|prd 2/.test(icsf);

      if (brand.includes('visa')) {
        if (psp) { c.visaSplit.add(psp); m.visaSplit.add(psp); }
        if (nA === 'l1' && psp) { c.visaL1.add(psp); m.visaL1.add(psp); }
        if (nE === 'l2' && psp) { c.visaEligibleL2.add(psp); m.visaEligibleL2.add(psp); }
        if ((nA === 'l2' || isL2ICSF) && psp) { c.visaApplicableL2.add(psp); m.visaApplicableL2.add(psp); }
        if (nE === 'l3' && psp) { c.visaEligibleL3.add(psp); m.visaEligibleL3.add(psp); }
        if (nA === 'l3' && psp) { c.visaApplicableL3.add(psp); m.visaApplicableL3.add(psp); }
        if ((interchange.includes('NON-QUALIFIED') || interchange.includes('NON QUAL') || interchange.includes('NON QL')) && psp) {
          c.visaDowngrades.add(psp); m.visaDowngrades.add(psp);
        }
      }
      if (brand.includes('mc') || brand.includes('mastercard')) {
        if (psp) { c.mcSplit.add(psp); m.mcSplit.add(psp); }
        if (nA === 'l1' && psp) { c.mcL1.add(psp); m.mcL1.add(psp); }
        if (nE === 'l2' && psp) { c.mcEligibleL2.add(psp); m.mcEligibleL2.add(psp); }
        if ((nA === 'l2' || isL2ICSF) && psp) { c.mcApplicableL2.add(psp); m.mcApplicableL2.add(psp); }
        if (nE === 'l3' && psp) { c.mcEligibleL3.add(psp); m.mcEligibleL3.add(psp); }
        if (nA === 'l3' && psp) { c.mcApplicableL3.add(psp); m.mcApplicableL3.add(psp); }
      }
      if (!isNaN(ic) && ic !== 0) { m.totalICPercent += ic; m.validICPercentCount++; }
    });

    setConsolidatedMetrics({
      averageICPercent: c.validICPercentCount > 0 ? (c.totalICPercent / c.validICPercentCount).toFixed(4) : '0.0000',
      countPspReference: c.countPspReference.size, totalCardTxns: c.totalCardTxns.size,
      visaSplit: c.visaSplit.size, mcSplit: c.mcSplit.size,
      visaEligibleL2: c.visaEligibleL2.size, visaApplicableL2: c.visaApplicableL2.size,
      visaEligibleL3: c.visaEligibleL3.size, visaApplicableL3: c.visaApplicableL3.size, visaL1: c.visaL1.size,
      mcEligibleL2: c.mcEligibleL2.size, mcApplicableL2: c.mcApplicableL2.size,
      mcEligibleL3: c.mcEligibleL3.size, mcApplicableL3: c.mcApplicableL3.size, mcL1: c.mcL1.size,
      visaDowngrades: c.visaDowngrades.size
    });

    setMerchantMetrics(Object.values(merchantGroups).map(m => ({
      merchantId: m.merchantId, cbSite: m.cbSite, pspReference: m.pspReference,
      totalCardTxns: m.totalCardTxns.size, visaSplit: m.visaSplit.size, mcSplit: m.mcSplit.size,
      visaEligibleL2: m.visaEligibleL2.size, visaApplicableL2: m.visaApplicableL2.size,
      visaEligibleL3: m.visaEligibleL3.size, visaApplicableL3: m.visaApplicableL3.size, visaL1: m.visaL1.size,
      mcEligibleL2: m.mcEligibleL2.size, mcApplicableL2: m.mcApplicableL2.size,
      mcEligibleL3: m.mcEligibleL3.size, mcApplicableL3: m.mcApplicableL3.size, mcL1: m.mcL1.size,
      visaDowngrades: m.visaDowngrades.size,
      averageICPercent: m.validICPercentCount > 0 ? (m.totalICPercent / m.validICPercentCount).toFixed(4) : '0.0000'
    })));

    calculateRefusalWarningAnalysis(data);
    calculateL2NotEligibleAnalysis(data);
  };

  const calculateRefusalWarningAnalysis = (data) => {
    const rGroups = {}, wGroups = {};
    data.forEach(row => {
      const brand = String(row['Global Card Brand'] || '').toLowerCase();
      const elig = normalizeLevel(row['Eligibility Level'] || '');
      const appl = normalizeLevel(row['Applied Level'] || '');
      const refusal = String(row['Refusal Reason'] || '').trim() || 'No Refusal';
      const warning = String(row['Warning Reason'] || '').trim() || 'No Warning';
      const psp = row['Adyen PSP Reference'] || '';

      [{ g: rGroups, r: refusal }, { g: wGroups, r: warning }].forEach(({ g, r }) => {
        if (!g[r]) g[r] = { total: new Set(), visaL2Eligible: new Set(), visaL2Applicable: new Set(), visaL3Eligible: new Set(), visaL3Applicable: new Set(), mcL2Eligible: new Set(), mcL2Applicable: new Set(), mcL3Eligible: new Set(), mcL3Applicable: new Set() };
        if (psp) g[r].total.add(psp);
        if (brand.includes('visa')) {
          if (elig === 'l2' && psp) g[r].visaL2Eligible.add(psp);
          if (appl === 'l2' && psp) g[r].visaL2Applicable.add(psp);
          if (elig === 'l3' && psp) g[r].visaL3Eligible.add(psp);
          if (appl === 'l3' && psp) g[r].visaL3Applicable.add(psp);
        }
        if (brand.includes('mc') || brand.includes('mastercard')) {
          if (elig === 'l2' && psp) g[r].mcL2Eligible.add(psp);
          if (appl === 'l2' && psp) g[r].mcL2Applicable.add(psp);
          if (elig === 'l3' && psp) g[r].mcL3Eligible.add(psp);
          if (appl === 'l3' && psp) g[r].mcL3Applicable.add(psp);
        }
      });
    });

    const convert = (g) => Object.entries(g).map(([reason, d]) => ({
      reason, total: d.total.size, visaL2Eligible: d.visaL2Eligible.size, visaL2Applicable: d.visaL2Applicable.size,
      visaL3Eligible: d.visaL3Eligible.size, visaL3Applicable: d.visaL3Applicable.size,
      mcL2Eligible: d.mcL2Eligible.size, mcL2Applicable: d.mcL2Applicable.size,
      mcL3Eligible: d.mcL3Eligible.size, mcL3Applicable: d.mcL3Applicable.size
    })).sort((a, b) => b.total - a.total);

    setRefusalReasonAnalysis(convert(rGroups));
    setWarningReasonAnalysis(convert(wGroups));
  };

  const calculateL2NotEligibleAnalysis = (data) => {
    const a = {
      visa: { total: new Set(), eligibleL2: new Set(), notEligibleL2: new Set(), byRefusalReason: {}, byWarningReason: {} },
      mc: { total: new Set(), eligibleL2: new Set(), notEligibleL2: new Set(), byRefusalReason: {}, byWarningReason: {} }
    };
    data.forEach(row => {
      const brand = String(row['Global Card Brand'] || '').toLowerCase();
      const elig = normalizeLevel(row['Eligibility Level'] || '');
      const refusal = String(row['Refusal Reason'] || '').trim() || 'No Refusal';
      const warning = String(row['Warning Reason'] || '').trim() || 'No Warning';
      const psp = row['Adyen PSP Reference'] || '';

      const process = (b) => {
        if (psp) a[b].total.add(psp);
        if (elig === 'l2' && psp) { a[b].eligibleL2.add(psp); }
        else if (psp) {
          a[b].notEligibleL2.add(psp);
          if (!a[b].byRefusalReason[refusal]) a[b].byRefusalReason[refusal] = new Set();
          a[b].byRefusalReason[refusal].add(psp);
          if (!a[b].byWarningReason[warning]) a[b].byWarningReason[warning] = new Set();
          a[b].byWarningReason[warning].add(psp);
        }
      };
      if (brand.includes('visa')) process('visa');
      if (brand.includes('mc') || brand.includes('mastercard')) process('mc');
    });

    const convertBrand = (d) => ({
      total: d.total.size, eligibleL2: d.eligibleL2.size, notEligibleL2: d.notEligibleL2.size,
      byRefusalReason: Object.entries(d.byRefusalReason).map(([r, s]) => ({ reason: r, count: s.size })).sort((a, b) => b.count - a.count),
      byWarningReason: Object.entries(d.byWarningReason).map(([r, s]) => ({ reason: r, count: s.size })).sort((a, b) => b.count - a.count)
    });
    setL2NotEligibleAnalysis({ visa: convertBrand(a.visa), mc: convertBrand(a.mc) });
  };

  const handleBack = (e) => { e.preventDefault(); navigate('/payments/l2l3-analysis'); };
  
  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const appText = localStorage.getItem('l2l3ApplicabilityFileText');
      const eligText = localStorage.getItem('l2l3EligibilityFileText');
      if (!appText || !eligText) { alert('Cannot refresh: File data not found.'); setRefreshing(false); return; }
      navigate('/payments/l2l3-analysis', { state: { refreshData: true, returnToInsights: true } });
    } catch (err) { console.error('Error refreshing:', err); setRefreshing(false); }
  };

  if (!processedData || !consolidatedMetrics) {
    return (
      <div className="insights-page">
        <div className="insights-header">
          <button onClick={handleBack} className="back-button">← Back to Analysis</button>
          <div className="header-title"><h1>L2/L3 Insights</h1></div>
        </div>
        <div className="no-data">
          <p>No processed data available. Please process data first.</p>
          <button onClick={handleBack} className="back-button">Go to Analysis</button>
        </div>
      </div>
    );
  }

  return (
    <div className="insights-page">
      <div className="insights-header">
        <button onClick={handleBack} className="back-button">← Back to Analysis</button>
        <button onClick={handleRefresh} className="refresh-button" disabled={refreshing}>{refreshing ? 'Refreshing...' : '🔄 Refresh'}</button>
        <div className="header-title">
          <h1>L2/L3 Insights</h1>
          <p>Consolidated and Merchant-Level Metrics</p>
        </div>
      </div>

      <GlobalFilter 
        merchantId={globalFilterMerchantId}
        setMerchantId={setGlobalFilterMerchantId}
        cbSiteId={globalFilterCbSiteId}
        setCbSiteId={setGlobalFilterCbSiteId}
      />

      <CollapsibleSection title="Consolidated Metrics">
        <div className="metrics-grid consolidated">
          <MetricCard label="Total Card Txns" value={consolidatedMetrics.totalCardTxns} />
          <MetricCard label="Visa Split" value={consolidatedMetrics.visaSplit} />
          <MetricCard label="MC Split" value={consolidatedMetrics.mcSplit} />
          <MetricCard label="Visa Eligible L2" value={consolidatedMetrics.visaEligibleL2} />
          <MetricCard label="Visa Applicable L2" value={consolidatedMetrics.visaApplicableL2} />
          <MetricCard label="Visa Eligible L3" value={consolidatedMetrics.visaEligibleL3} />
          <MetricCard label="Visa Applicable L3" value={consolidatedMetrics.visaApplicableL3} />
          <MetricCard label="Visa Applicable L1" value={consolidatedMetrics.visaL1} />
          <MetricCard label="MC Eligible L2" value={consolidatedMetrics.mcEligibleL2} />
          <MetricCard label="MC Applicable L2" value={consolidatedMetrics.mcApplicableL2} />
          <MetricCard label="MC Eligible L3" value={consolidatedMetrics.mcEligibleL3} />
          <MetricCard label="MC Applicable L3" value={consolidatedMetrics.mcApplicableL3} />
          <MetricCard label="MC Applicable L1" value={consolidatedMetrics.mcL1} />
          <MetricCard label="Visa Downgrades" value={consolidatedMetrics.visaDowngrades} warning />
          <MetricCard label="PSP References" value={consolidatedMetrics.countPspReference} />
          <MetricCard label="Average IC%" value={`${consolidatedMetrics.averageICPercent}%`} />
        </div>
      </CollapsibleSection>

      <CollapsibleSection title="Eligibility & Applicability Rates">
        <div className="metrics-grid consolidated">
          <PercentageCard label="Visa L2 Eligibility" num={consolidatedMetrics.visaEligibleL2} den={consolidatedMetrics.visaSplit} />
          <PercentageCard label="Visa L2 Applicability" num={consolidatedMetrics.visaApplicableL2} den={consolidatedMetrics.visaEligibleL2} />
          <PercentageCard label="Visa L3 Eligibility" num={consolidatedMetrics.visaEligibleL3} den={consolidatedMetrics.visaSplit} />
          <PercentageCard label="Visa L3 Applicability" num={consolidatedMetrics.visaApplicableL3} den={consolidatedMetrics.visaEligibleL3} />
          <PercentageCard label="MC L2 Eligibility" num={consolidatedMetrics.mcEligibleL2} den={consolidatedMetrics.mcSplit} />
          <PercentageCard label="MC L2 Applicability" num={consolidatedMetrics.mcApplicableL2} den={consolidatedMetrics.mcEligibleL2} />
          <PercentageCard label="MC L3 Eligibility" num={consolidatedMetrics.mcEligibleL3} den={consolidatedMetrics.mcSplit} />
          <PercentageCard label="MC L3 Applicability" num={consolidatedMetrics.mcApplicableL3} den={consolidatedMetrics.mcEligibleL3} />
        </div>
      </CollapsibleSection>

      <CollapsibleSection title="Card Brand Comparison">
        <CardBrandComparison metrics={consolidatedMetrics} />
      </CollapsibleSection>

      <CollapsibleSection title="Merchant-Level Metrics">
        <MerchantSelector merchants={merchantMetrics} selected={selectedMerchant} setSelected={setSelectedMerchant}
          search={merchantSearchTerm} setSearch={setMerchantSearchTerm} showDropdown={showMerchantDropdown} setShowDropdown={setShowMerchantDropdown} />
        {selectedMerchant ? (
          <MerchantDetail merchant={merchantMetrics.find(m => m.merchantId === selectedMerchant)} />
        ) : (
          <MerchantTable merchants={merchantMetrics} onSelect={(m) => { setSelectedMerchant(m.merchantId); setMerchantSearchTerm(m.cbSite ? `${m.merchantId} - ${m.cbSite}` : m.merchantId); }} />
        )}
      </CollapsibleSection>

      {refusalReasonAnalysis && warningReasonAnalysis && (
        <CollapsibleSection title="Refusal & Warning Charts">
          <div className="side-by-side-charts">
            <ReasonChart data={refusalReasonAnalysis} title="Top Refusal Reasons" exclude="No Refusal" />
            <ReasonChart data={warningReasonAnalysis} title="Top Warning Reasons" exclude="No Warning" />
          </div>
        </CollapsibleSection>
      )}

      {refusalReasonAnalysis && <ReasonTable data={refusalReasonAnalysis} title="L2/L3 by Refusal Reason" type="Refusal" />}
      {warningReasonAnalysis && <ReasonTable data={warningReasonAnalysis} title="L2/L3 by Warning Reason" type="Warning" />}
      {l2NotEligibleAnalysis && <L2NotEligibleSection analysis={l2NotEligibleAnalysis} />}
    </div>
  );
};

/* ==================== COMPONENTS ==================== */

const GlobalFilter = ({ merchantId, setMerchantId, cbSiteId, setCbSiteId }) => (
  <div className="global-filter-section">
    <div className="global-filter-header">
      <h3>Global Filter</h3>
      <p>Filter all metrics by Merchant ID and CB Site ID</p>
    </div>
    <div className="global-filter-controls">
      <div className="filter-control-group">
        <label htmlFor="globalMerchantId">Merchant ID:</label>
        <input
          type="text"
          id="globalMerchantId"
          placeholder="Enter Merchant ID..."
          value={merchantId}
          onChange={(e) => setMerchantId(e.target.value)}
          className="filter-input"
        />
      </div>
      <div className="filter-control-group">
        <label htmlFor="globalCbSiteId">CB Site ID:</label>
        <input
          type="text"
          id="globalCbSiteId"
          placeholder="Enter CB Site ID..."
          value={cbSiteId}
          onChange={(e) => setCbSiteId(e.target.value)}
          className="filter-input"
        />
      </div>
      {(merchantId || cbSiteId) && (
        <button
          className="clear-filter-button"
          onClick={() => {
            setMerchantId('');
            setCbSiteId('');
          }}
        >
          Clear Filters
        </button>
      )}
    </div>
  </div>
);

const MetricCard = ({ label, value, warning }) => (
  <div className="metric-card">
    <div className="metric-label">{label}</div>
    <div className={`metric-value ${warning ? 'warning' : ''}`}>{typeof value === 'number' ? value.toLocaleString() : value}</div>
  </div>
);

const PercentageCard = ({ label, num, den }) => {
  const pct = den > 0 ? ((num / den) * 100).toFixed(2) : '0.00';
  return (
    <div className="metric-card percentage-card">
      <div className="metric-label">{label}</div>
      <div className="metric-value">{pct}%</div>
      <div className="metric-subtext">{num.toLocaleString()} / {den.toLocaleString()}</div>
    </div>
  );
};

const CollapsibleSection = ({ title, children, defaultExpanded = true }) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  return (
    <div className="metrics-section collapsible-section">
      <div className="section-header" onClick={() => setExpanded(!expanded)}>
        <h2>{title}</h2>
        <span className={`expand-arrow ${expanded ? 'expanded' : ''}`}>▼</span>
      </div>
      {expanded && <div className="section-content">{children}</div>}
    </div>
  );
};

const CardBrandComparison = ({ metrics }) => {
  const chartData = {
    labels: ['Eligible L2', 'Applied L2', 'Eligible L3', 'Applied L3', 'Applied L1'],
    datasets: [
      { label: 'Visa', data: [metrics.visaEligibleL2, metrics.visaApplicableL2, metrics.visaEligibleL3, metrics.visaApplicableL3, metrics.visaL1], backgroundColor: 'rgba(99,102,241,0.8)', borderRadius: 3 },
      { label: 'Mastercard', data: [metrics.mcEligibleL2, metrics.mcApplicableL2, metrics.mcEligibleL3, metrics.mcApplicableL3, metrics.mcL1], backgroundColor: 'rgba(236,72,153,0.8)', borderRadius: 3 }
    ]
  };
  const opts = {
    responsive: true, maintainAspectRatio: false,
    layout: { padding: 0 },
    plugins: { legend: { position: 'top', labels: { padding: 8, usePointStyle: true, font: { size: 11 } } } },
    scales: {
      y: { beginAtZero: true, grid: { color: 'rgba(0,0,0,0.05)' }, ticks: { font: { size: 10 } } },
      x: { grid: { display: false }, ticks: { font: { size: 10 } } }
    },
    barPercentage: 0.8, categoryPercentage: 0.85
  };
  return <div className="chart-wrapper-brand"><BarChart chartData={chartData} chartOptions={opts} /></div>;
};

const MerchantSelector = ({ merchants, selected, setSelected, search, setSearch, showDropdown, setShowDropdown }) => (
  <div className="merchant-selector">
    <label>Select Merchant:</label>
    <div className="searchable-dropdown">
      <input type="text" placeholder="Search..." value={search} className="merchant-search-input"
        onChange={(e) => { setSearch(e.target.value); setShowDropdown(true); }}
        onFocus={() => setShowDropdown(true)} onBlur={() => setTimeout(() => setShowDropdown(false), 200)} />
      {showDropdown && (
        <div className="merchant-dropdown-list">
          <div className={`merchant-dropdown-item ${!selected ? 'selected' : ''}`} onClick={() => { setSelected(null); setSearch(''); }}>All Merchants</div>
          {merchants.filter(m => !search || (m.merchantId || '').toLowerCase().includes(search.toLowerCase()) || (m.cbSite || '').toLowerCase().includes(search.toLowerCase()))
            .map((m, i) => (
              <div key={i} className={`merchant-dropdown-item ${selected === m.merchantId ? 'selected' : ''}`}
                onClick={() => { setSelected(m.merchantId); setSearch(m.cbSite ? `${m.merchantId} - ${m.cbSite}` : m.merchantId); }}>
                {m.cbSite ? `${m.merchantId} - ${m.cbSite}` : m.merchantId} ({m.totalCardTxns} txns)
              </div>
            ))}
        </div>
      )}
    </div>
  </div>
);

const MerchantTable = ({ merchants, onSelect }) => (
  <div className="merchants-table-container">
    <table className="merchants-table">
      <thead>
        <tr>
          <th>UUID</th><th>cb_site</th><th>Txns</th><th>Visa</th><th>MC</th>
          <th>V L2 Elig</th><th>V L2 App</th><th>V L3 Elig</th><th>V L3 App</th>
          <th>MC L2 Elig</th><th>MC L2 App</th><th>MC L3 Elig</th><th>MC L3 App</th>
          <th>Downgrades</th><th>Avg IC%</th>
        </tr>
      </thead>
      <tbody>
        {merchants.map((m, i) => (
          <tr key={i} className="clickable-row" onClick={() => onSelect(m)}>
            <td>{m.merchantId}</td><td>{m.cbSite || 'N/A'}</td>
            <td>{m.totalCardTxns.toLocaleString()}</td><td>{m.visaSplit.toLocaleString()}</td><td>{m.mcSplit.toLocaleString()}</td>
            <td>{m.visaEligibleL2.toLocaleString()}</td><td>{m.visaApplicableL2.toLocaleString()}</td>
            <td>{m.visaEligibleL3.toLocaleString()}</td><td>{m.visaApplicableL3.toLocaleString()}</td>
            <td>{m.mcEligibleL2.toLocaleString()}</td><td>{m.mcApplicableL2.toLocaleString()}</td>
            <td>{m.mcEligibleL3.toLocaleString()}</td><td>{m.mcApplicableL3.toLocaleString()}</td>
            <td className={m.visaDowngrades > 0 ? 'warning' : ''}>{m.visaDowngrades.toLocaleString()}</td>
            <td>{m.averageICPercent}%</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const MerchantDetail = ({ merchant }) => {
  if (!merchant) return null;
  return (
    <div className="merchant-detail">
      <h3>{merchant.cbSite ? `${merchant.merchantId} - ${merchant.cbSite}` : merchant.merchantId}</h3>
      <div className="metrics-grid merchant">
        <MetricCard label="Total Txns" value={merchant.totalCardTxns} />
        <MetricCard label="Visa Split" value={merchant.visaSplit} />
        <MetricCard label="MC Split" value={merchant.mcSplit} />
        <MetricCard label="Visa Eligible L2" value={merchant.visaEligibleL2} />
        <MetricCard label="Visa Applied L2" value={merchant.visaApplicableL2} />
        <MetricCard label="Visa Eligible L3" value={merchant.visaEligibleL3} />
        <MetricCard label="Visa Applied L3" value={merchant.visaApplicableL3} />
        <MetricCard label="MC Eligible L2" value={merchant.mcEligibleL2} />
        <MetricCard label="MC Applied L2" value={merchant.mcApplicableL2} />
        <MetricCard label="MC Eligible L3" value={merchant.mcEligibleL3} />
        <MetricCard label="MC Applied L3" value={merchant.mcApplicableL3} />
        <MetricCard label="Downgrades" value={merchant.visaDowngrades} warning />
        <MetricCard label="Avg IC%" value={`${merchant.averageICPercent}%`} />
      </div>
    </div>
  );
};

const ReasonChart = ({ data, title, exclude }) => {
  const filtered = data.filter(d => d.reason !== exclude).sort((a, b) => b.total - a.total).slice(0, 8);
  const chartData = {
    labels: filtered.map(d => d.reason.length > 25 ? d.reason.slice(0, 22) + '...' : d.reason),
    datasets: [{ label: 'Count', data: filtered.map(d => d.total), backgroundColor: 'rgba(99,102,241,0.8)', borderRadius: 3 }]
  };
  const opts = {
    responsive: true, maintainAspectRatio: false, indexAxis: 'y',
    layout: { padding: { left: 0, right: 10, top: 0, bottom: 0 } },
    plugins: { legend: { display: false } },
    scales: {
      x: { beginAtZero: true, grid: { display: false }, ticks: { font: { size: 10 } } },
      y: { grid: { display: false }, ticks: { font: { size: 10 }, padding: 0 } }
    }
  };
  return (
    <div className="chart-panel">
      <h3>{title}</h3>
      <div className="chart-wrapper"><BarChart chartData={chartData} chartOptions={opts} /></div>
    </div>
  );
};

const ReasonTable = ({ data, title, type }) => {
  const [expandedRows, setExpandedRows] = useState({});
  const toggle = (i) => setExpandedRows(p => ({ ...p, [i]: !p[i] }));
  const trunc = (s, i) => s.length <= 60 ? s : (expandedRows[i] ? s : s.slice(0, 57) + '...');

  return (
    <CollapsibleSection title={title} defaultExpanded={false}>
      <div className="analysis-table-container">
        <table className="analysis-table">
          <thead>
            <tr><th>{type} Reason</th><th>Total</th><th colSpan="2">Visa L2</th><th colSpan="2">Visa L3</th><th colSpan="2">MC L2</th><th colSpan="2">MC L3</th></tr>
            <tr className="sub-header"><th></th><th></th><th>Elig</th><th>App</th><th>Elig</th><th>App</th><th>Elig</th><th>App</th><th>Elig</th><th>App</th></tr>
          </thead>
          <tbody>
            {data.map((r, i) => (
              <tr key={i}>
                <td className="reason-cell">
                  <span className="reason-text">{trunc(r.reason, i)}</span>
                  {r.reason.length > 60 && <button className="expand-reason-btn" onClick={() => toggle(i)}>{expandedRows[i] ? '▼' : '▶'}</button>}
                </td>
                <td className="number-cell">{r.total.toLocaleString()}</td>
                <td className="number-cell">{r.visaL2Eligible.toLocaleString()}</td>
                <td className="number-cell">{r.visaL2Applicable.toLocaleString()}</td>
                <td className="number-cell">{r.visaL3Eligible.toLocaleString()}</td>
                <td className="number-cell">{r.visaL3Applicable.toLocaleString()}</td>
                <td className="number-cell">{r.mcL2Eligible.toLocaleString()}</td>
                <td className="number-cell">{r.mcL2Applicable.toLocaleString()}</td>
                <td className="number-cell">{r.mcL3Eligible.toLocaleString()}</td>
                <td className="number-cell">{r.mcL3Applicable.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </CollapsibleSection>
  );
};

const L2NotEligibleSection = ({ analysis }) => (
  <CollapsibleSection title="Why L2 Was Not Eligible" defaultExpanded={false}>
    <div className="l2-not-eligible-container">
      <L2BrandBreakdown brand="Visa" data={analysis.visa} />
      <L2BrandBreakdown brand="Mastercard" data={analysis.mc} />
    </div>
  </CollapsibleSection>
);

const L2BrandBreakdown = ({ brand, data }) => {
  const [expandedReasons, setExpandedReasons] = useState({});
  const toggle = (k) => setExpandedReasons(p => ({ ...p, [k]: !p[k] }));
  const trunc = (s, k) => s.length <= 60 ? s : (expandedReasons[k] ? s : s.slice(0, 57) + '...');

  const renderList = (items, prefix) => items.slice(0, 10).map((item, i) => {
    const k = `${prefix}-${i}`;
    return (
      <div key={i} className="reason-item">
        <span className="reason-name">
          {trunc(item.reason, k)}
          {item.reason.length > 60 && <button className="expand-reason-btn" onClick={() => toggle(k)}>{expandedReasons[k] ? '▼' : '▶'}</button>}
        </span>
        <span className="reason-count">{item.count.toLocaleString()}</span>
      </div>
    );
  });

  return (
    <div className="l2-breakdown-section">
      <h3>{brand} Transactions</h3>
      <div className="l2-summary">
        <div className="summary-item"><span className="summary-label">Total:</span><span className="summary-value">{data.total.toLocaleString()}</span></div>
        <div className="summary-item"><span className="summary-label">Eligible L2:</span><span className="summary-value success">{data.eligibleL2.toLocaleString()}</span></div>
        <div className="summary-item"><span className="summary-label">Not Eligible L2:</span><span className="summary-value warning">{data.notEligibleL2.toLocaleString()}</span></div>
      </div>
      {data.byRefusalReason.length > 0 && (
        <div className="reason-breakdown"><h4>By Refusal Reason</h4><div className="reason-list">{renderList(data.byRefusalReason, `${brand}-ref`)}</div></div>
      )}
      {data.byWarningReason.length > 0 && (
        <div className="reason-breakdown"><h4>By Warning Reason</h4><div className="reason-list">{renderList(data.byWarningReason, `${brand}-warn`)}</div></div>
      )}
    </div>
  );
};

export default L2L3InsightsPage;