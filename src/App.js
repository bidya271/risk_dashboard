import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate, Outlet } from 'react-router-dom';
import './App.css';

import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import CaseManagementPage from './pages/CaseManagementPage';
import Header from './components/Layout/Header';
import Sidebar from './components/Layout/Sidebar';
import MerchantDetailPage from './pages/MerchantDetailPage';
import ConfigurationPage from './pages/ConfigurationPage';
import AuditLogPage from './pages/AuditLogPage';
import DataConnectionsPage from './pages/DataConnectionsPage';
import MerchantRiskAssessmentPage from './pages/MerchantRiskAssessmentPage'; // <-- IMPORT NEW PAGE

// Placeholders
import MerchantActionsPage from './pages/MerchantActionsPage';
import RiskRegisterPage from './pages/RiskRegisterPage';
import L2L3AnalysisPage from './pages/L2L3AnalysisPage';
import L2L3InsightsPage from './pages/L2L3InsightsPage';
const VendorAssessmentPlaceholderPage = () => <div style={{padding: '25px' }}><div style={{marginBottom: '25px'}}><h2>Vendor Assessment (TPRM)</h2></div><p>This module is under construction.</p></div>;
const PaymentsTransactionsPlaceholderPage = () => <div style={{padding: '25px' }}><div style={{marginBottom: '25px'}}><h2>Transaction Lookup</h2></div><p>This module is under construction.</p></div>;


function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const LoginPageWithNavigation = () => {
    const navigate = useNavigate();
    const handleLoginSuccess = () => {
      setIsAuthenticated(true);
      navigate('/dashboard');
    };
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  };

  const ProtectedLayout = () => {
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

    const toggleSidebar = () => {
      setIsSidebarCollapsed(!isSidebarCollapsed);
    };

    if (!isAuthenticated) {
      return <Navigate to="/login" replace />;
    }
    return (
      <div className={`app-layout ${isSidebarCollapsed ? 'sidebar-collapsed-layout' : ''}`}>
        <Header setIsAuthenticated={setIsAuthenticated} />
        <div className="app-body">
          <Sidebar isCollapsed={isSidebarCollapsed} toggleSidebar={toggleSidebar} />
          <main className="app-content">
            <Outlet /> 
          </main>
        </div>
      </div>
    );
  };

  return (
    <Router>
      <Routes>
        <Route path="/login" element={<LoginPageWithNavigation />} />
        
        <Route element={<ProtectedLayout />}>
          {/* PAYMENTS */}
          <Route path="/dashboard" element={<DashboardPage />} /> 
          <Route path="/case-management" element={<CaseManagementPage />} />
          <Route path="/payments/merchant-actions" element={<MerchantActionsPage />} />
          <Route path="/payments/transactions" element={<PaymentsTransactionsPlaceholderPage />} /> 
          <Route path="/payments/l2l3-analysis" element={<L2L3AnalysisPage />} />
          <Route path="/payments/l2l3-insights" element={<L2L3InsightsPage />} />
          <Route path="/merchant/:merchantId" element={<MerchantDetailPage />} /> 

          {/* RISK */}
          <Route path="/risk/merchant-assessment" element={<MerchantRiskAssessmentPage />} /> {/* <-- ADDED ROUTE */}
          <Route path="/risk/vendor-assessment" element={<VendorAssessmentPlaceholderPage />} />
          <Route path="/risk/risk-register" element={<RiskRegisterPage />} />
          <Route path="/risk/configuration" element={<ConfigurationPage />} />
          <Route path="/risk/audit-logs" element={<AuditLogPage />} />

          {/* SYSTEM */}
          <Route path="/system/data-connections" element={<DataConnectionsPage />} />
        </Route>

        <Route
          path="/"
          element={isAuthenticated ? <Navigate to="/dashboard" /> : <Navigate to="/login" />}
        />
      </Routes>
    </Router>
  );
}

export default App;